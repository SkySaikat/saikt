import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/instrument-sans/wght.css';
import './site.css';
import './skills.css';
import './theme.css';
import './hero.css';
import Lenis from 'lenis';
import {projects,expertise} from './data.js';
import {initFrames} from './frames.js';
import {initTheme} from './theme.js';
import {initLoader} from './loader.js';
import {initContact} from './contact.js';
import {renderFeatured,renderProjectDetail} from './project-renderer.js';

const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const html=document.documentElement,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const featured=projects.slice(0,6);
let world=null,lenis=null;
const loading=initLoader();
const live=()=>html.classList.contains('live');

/* ---------- Dialogs ---------- */
let lastFocus=null;
function openDialog(dialog){lastFocus=document.activeElement;dialog.showModal();lenis?.stop()}
$$('dialog').forEach(dialog=>{
  $('.dialog-close',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()});
  dialog.addEventListener('close',()=>{if($('dialog[open]'))return;lenis?.start();lastFocus?.focus({preventScroll:true})});
});
function openProject(id){
  const p=projects.find(item=>item.id===id);if(!p)return;
  const dialog=$('#project-dialog');if(dialog.open)dialog.close();
  $('#project-detail').innerHTML=renderProjectDetail(p);dialog.setAttribute('aria-labelledby','project-dialog-title');openDialog(dialog);dialog.scrollTop=0;
}
$('#featured').innerHTML=featured.map((p,i)=>renderFeatured(p,i,featured,projects.length)).join('');
document.addEventListener('click',event=>{const b=event.target.closest('[data-project]');if(b)openProject(b.dataset.project)});

/* ---------- Project index ---------- */
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
  const filter=button.dataset.filter;let shown=0;
  $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  $$('.row').forEach(row=>{const p=projects.find(item=>item.id===row.dataset.id);row.hidden=filter!=='all'&&!p.category.includes(filter);if(!row.hidden)shown++});
  $('#work-count').textContent=`${shown} project${shown===1?'':'s'}`;measure();
}));
$$('.row').forEach(row=>{
  const show=()=>world?.preview(projects.find(p=>p.id===row.dataset.id).image);
  row.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')show()});row.addEventListener('focusin',show);
});
$('.rows').addEventListener('pointerleave',()=>world?.preview(null));$('.rows').addEventListener('focusout',event=>{if(!$('.rows').contains(event.relatedTarget))world?.preview(null)});

/* ---------- Skills: one part of the glasses each ---------- */
const skills=$$('.skill'),skillsBox=$('.skills');let step=-1;
// Where a card has just come to rest and nothing covers it yet.
const stepAt=i=>world.state.score.cards[i]+2;
function setStep(i){if(i===step)return;step=i;const {part=null,tint}=skills[i]?.dataset||{};world?.highlight(part,theme.dark&&NIGHT_TINT[part]||tint)}
// Two cards change colour at night, so their parts change with them.
const NIGHT_TINT={front:'#5cc3f2',temples:'#ffb21a'};
// With enlarged text a card could run off the screen, where it cannot be scrolled to. Then the pile starts higher.
function fitCards(){
  skillsBox.style.removeProperty('--over');if(!live())return;
  skillsBox.style.setProperty('--card','0px');
  const over=Math.max(0,...skills.map(s=>s.offsetHeight+parseFloat(getComputedStyle(s).top)-innerHeight));
  skillsBox.style.removeProperty('--card');if(over)skillsBox.style.setProperty('--over',`${Math.ceil(over)}px`);
}

/* ---------- Moving around ---------- */
// Where a section reads best in the 3D version.
function destination(id){
  // The page may have just changed length (project filter), so measure before aiming.
  lenis?.resize();world?.refresh();
  const boxes=world.state.score.boxes,skill=/^#expertise-(\d)$/.exec(id);
  if(id==='#home')return 0;if(id==='#contact')return document.documentElement.scrollHeight-innerHeight;
  if(id==='#work')return boxes.work.at(.05);if(id==='#testimonials')return boxes.testimonials.at(.25);
  if(id==='#expertise')return stepAt(0);if(skill)return stepAt(skill[1]-1);
  return $(id).getBoundingClientRect().top+scrollY;
}
function jump(top){if(lenis)lenis.scrollTo(top,{immediate:true,force:true});else scrollTo({top,behavior:'instant'})}
function openFromHash(){
  const id=location.hash;if(id.startsWith('#project-'))return openProject(id.slice(9));
  const target=/^#[\w-]+$/.test(id)&&$(id);if(!target)return;
  if(live())jump(destination(id));else target.scrollIntoView()
}
addEventListener('hashchange',openFromHash);
// The two versions have different heights, so remember the section rather than the pixel.
function whereabouts(){
  const all=$$('main>section'),line=scrollY+innerHeight*.35;if(scrollY<innerHeight*.25)return null;
  const s=all.filter(e=>e.getBoundingClientRect().top+scrollY<=line).pop()||all[0],top=s.getBoundingClientRect().top+scrollY;
  return {id:`#${s.id}`,part:(scrollY-top)/s.offsetHeight,live:live()};
}
function returnTo(spot){
  if(!spot||!$(spot.id))return;const s=$(spot.id);
  if(spot.live!==live()&&live()&&/work|expertise|testimonials|contact/.test(spot.id))return jump(destination(spot.id));
  jump(s.getBoundingClientRect().top+scrollY+Math.max(spot.live===live()?-1:0,spot.live===live()||/about|projects|faq/.test(spot.id)?spot.part:0)*s.offsetHeight);
}
function go(target){
  if(typeof target==='string')target=$(target).getBoundingClientRect().top+scrollY;
  if(lenis)lenis.scrollTo(target,{duration:Math.min(3.2,1+Math.abs(target-scrollY)/innerHeight*.12),lock:false});else scrollTo({top:target});
}
document.addEventListener('click',event=>{
  const a=event.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href');if(id.length<2||!$(id))return;
  event.preventDefault();closeMenus();history.replaceState(null,'',id==='#home'?location.pathname:id);
  const target=$(id);if(!live()){target.scrollIntoView();}
  else go(destination(id));
  target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
});
const menu=$('#menu-open'),adjust=$('#adjust-open');
function closeMenus(){html.classList.remove('bar-away');html.classList.remove('menu');menu.setAttribute('aria-expanded','false');$('#adjust').hidden=true;adjust.setAttribute('aria-expanded','false')}
menu.addEventListener('click',()=>{const open=!html.classList.contains('menu');closeMenus();html.classList.toggle('menu',open);menu.setAttribute('aria-expanded',String(open))});
adjust.addEventListener('click',()=>{const open=$('#adjust').hidden;closeMenus();$('#adjust').hidden=!open;adjust.setAttribute('aria-expanded',String(open))});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&(html.classList.contains('menu')||!$('#adjust').hidden)){const back=$('#adjust').hidden?menu:adjust;closeMenus();back.focus()}});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.bar')&&(html.classList.contains('menu')||!$('#adjust').hidden))closeMenus()});

/* ---------- Day and night ---------- */
const theme=initTheme($('#theme'),()=>{world?.setTheme(theme.name);toolbar();const i=step;step=-1;if(live())setStep(i)});

/* ---------- Search (local, nothing leaves the page) ---------- */
const commands=[...projects.map(p=>({title:p.title,detail:p.subtitle,words:[p.description,...p.tags,...p.category].join(' '),run:()=>openProject(p.id)})),
  ...expertise.map((e,i)=>({title:e.title,detail:e.skills.slice(0,4).join(', '),words:`${e.skills.join(' ')} ${e.partName}`,run:()=>{if(live())go(stepAt(i));else skills[i].scrollIntoView({block:'center'})}})),
  {title:'Dark mode or light mode',detail:'Switch the colours of the site',words:'theme night day colour color lamp',run:()=>theme.toggle()},{title:'Write to me',detail:'hi@saikatchowdhury.com',words:'contact email hire project',run:()=>$('.contact [data-contact-open]').click()},{title:'About me',detail:'Wonder Web Studio, Chattogram',words:'about founder team lead cv',run:()=>go('#about')}];
let matches=[],picked=0;
function search(){
  const query=$('#search-input').value.toLowerCase().trim().split(/\s+/);
  matches=commands.filter(c=>query.every(q=>`${c.title} ${c.detail} ${c.words}`.toLowerCase().includes(q))).slice(0,7);picked=0;
  $('#search-results').innerHTML=matches.length?matches.map((c,i)=>`<button type="button" data-result="${i}"${i?'':' class="picked"'}><strong>${c.title.replace('&','&amp;')}</strong><span>${c.detail.replace('&','&amp;')}</span></button>`).join(''):'<p>Nothing matches that. Try a tool, such as React or n8n.</p>';
}
function run(i){const c=matches[i];if(!c)return;const d=$('#search-dialog');d.addEventListener('close',c.run,{once:true});d.close()}
const openSearch=()=>{$('#search-input').value='';search();openDialog($('#search-dialog'));$('#search-input').focus()};
$('#search-open').addEventListener('click',openSearch);$('#search-input').addEventListener('input',search);
$('#search-results').addEventListener('click',event=>{const b=event.target.closest('[data-result]');if(b)run(Number(b.dataset.result))});
$('#search-input').addEventListener('keydown',event=>{
  if(event.key==='Enter'){event.preventDefault();run(picked)}
  const d={ArrowDown:1,ArrowUp:-1}[event.key];if(!d||!matches.length)return;event.preventDefault();picked=(picked+d+matches.length)%matches.length;$$('[data-result]').forEach((b,i)=>b.classList.toggle('picked',i===picked));
});
document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();if($('#search-dialog').open)$('#search-dialog').close();else if(!$('dialog[open]'))openSearch()}});

/* ---------- Contact and small things ---------- */
let toastTimer;function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('on'),3000)}
$('#copy-email').addEventListener('click',async()=>{try{await navigator.clipboard.writeText('hi@saikatchowdhury.com');toast('Email address copied')}catch{toast('hi@saikatchowdhury.com')}});
initContact(openDialog);
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit'});
const tell=()=>$$('[data-local-time]').forEach(e=>{e.textContent=clock.format(new Date())});tell();setInterval(tell,20000);toolbar();
$('#year').textContent=new Date().getFullYear();
const frame=initFrames(f=>world?.setTint(f.tint,f.solid));

/* ---------- The world ---------- */
const features=$$('.feature'),lensed=$$('[data-lens]'),heroLead=$('.hero-lead'),heroCue=$('.hero-cue');
const show=(element,o)=>{const v=o<.01?0:o>.99?1:o;if(element._o===v)return;element._o=v;element.style.opacity=v;element.classList.toggle('off',!v)};
const between=(v,a,b,c,d)=>clamp((v-a)/(b-a))*(1-clamp((v-c)/(d-c)));
function toolbar(){$('meta[name=theme-color]').content=getComputedStyle(html).getPropertyValue(`--${html.dataset.world||'marigold'}`).trim()}
function onFrame(portal,p){
  const now=portal.p>.66?portal.to:portal.from;if(html.dataset.world!==now){html.dataset.world=now;toolbar()}
  html.classList.toggle('flowing',(p.focus>1&&p.work<-.12)||(p.work>1&&p.expertise<-.12)||(p.expertise>1&&p.words<-.12)||(p.words>1&&p.contact<-.3));
  show(heroLead,1-clamp((p.hero-.04)/.14));show(heroCue,1-clamp(p.hero/.05));
  features.forEach((f,i)=>{const d=p.work*featured.length-i,o=i===0?1-clamp((d-.86)/.05):between(d,.02,.07,.86,.91);show(f,p.work<-.06||(i===0&&d<-.3)?0:o*(i===0?clamp((d+.1)/.08):1));f.style.setProperty('--shift',`${(d-.45)*-46}px`)});
  // A new card takes over, and its part lights up, once it covers most of the one before.
  setStep(world.state.score.cards.filter(at=>scrollY>=at-innerHeight*.3).length-1);
  // On phones the glasses leave through the heading's place, so the heading goes first.
  const S=world.state.score,small=innerWidth<820||innerWidth/innerHeight<.9;
  show($('.skills h2'),clamp(1+(scrollY-S.boxes.expertise.top)/(innerHeight*.14))*(small?1-clamp((scrollY-S.release)/innerHeight*8+2.4):1));
  const words=p.words,contact=p.contact,rects=(words>-.2&&words<1.2)||contact>-.4?world.lensRects():null;
  if(rects)for(const e of lensed){
    const quote=e.tagName==='FIGURE',narrow=innerWidth<820||innerWidth/innerHeight<.9,i=Number(e.dataset.lens);
    // Turned round, the pair is mirrored: the second lens is on the left.
    const r=rects[quote?i:1-i];
    if(!quote&&narrow){show(e,clamp((contact-.2)/.2));if(i===1){e.style.transform='';e.style.width='';continue}}
    const lens=!quote&&narrow?rects.reduce((a,b)=>Math.abs(a.x-innerWidth/2)<Math.abs(b.x-innerWidth/2)?a:b):r;
    e.style.width=`${lens.w*.8}px`;e.style.setProperty('--lens',`${lens.w}px`);e.style.transform=`translate(${lens.x}px,${lens.y}px) translate(-50%,-50%)`;
    show(e,quote?between(words,.06,.13,.9,.97):clamp((contact-.2)/.2));
  }
  show($('.words h2'),between(words,.02,.1,.9,.97));show($('.contact footer'),clamp((contact-.3)/.2));
}
// In the still version the bar takes the colour of the section under it.
function barWorld(){if(live())return;const s=$$('main>section').filter(e=>e.getBoundingClientRect().top<=60).pop();html.dataset.world=s?.dataset.world||'marigold'}
let lastY=0;addEventListener('scroll',()=>{barWorld();const y=scrollY;if(Math.abs(y-lastY)<6)return;html.classList.toggle('bar-away',y>lastY&&y>200&&!html.classList.contains('menu')&&$('#adjust').hidden);lastY=y},{passive:true});
let measuring=0;function measure(){cancelAnimationFrame(measuring);measuring=requestAnimationFrame(()=>{fitCards();lenis?.resize();world?.refresh()})}
function smooth(on){
  if(on&&!lenis){lenis=new Lenis({lerp:.09,wheelMultiplier:.9});const loop=t=>{if(!lenis)return;lenis.raf(t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
  if(!on&&lenis){lenis.destroy();lenis=null}
}
const cleared=()=>{heroLead.style.translate='';[heroLead,heroCue,...features,...lensed,$('.skills h2'),$('.words h2'),$('.contact footer')].forEach(e=>{e._o=undefined;e.classList.remove('off');e.style.opacity=e.style.transform=e.style.width=''});fitCards();step=-1};
// Hidden words stay readable by keyboard and screen reader; focusing them brings their scene.
document.addEventListener('focusin',event=>{
  if(!live()||!event.target.matches(':focus-visible'))return;
  const box=event.target.closest('.hero-lead,.feature,[data-lens],.contact footer');if(!box)return;
  if(box._o>.9)return;
  const b=world.state.score.boxes;
  const top=box===heroLead?0:box.matches('.feature')?b.work.at((features.indexOf(box)+.45)/featured.length):box.closest('.words')?b.testimonials.at(.4):destination('#contact');
  requestAnimationFrame(()=>jump(top));
});

/* ---------- 3D version on, still version off ---------- */
const motion=$('#motion'),calm=matchMedia('(prefers-reduced-motion: reduce)');
// Scenes are one screen tall. On a very short screen their words would be cut off, so the still version is used.
const roomy=()=>innerHeight>=(innerWidth>=820&&innerWidth/innerHeight>=.9?560:480);
const wanted=()=>motion.checked&&!motion.disabled&&roomy();
let making=null;
function makeWorld(){
  return making??=(async()=>{
    const [{createWorld},{TextureLoader}]=await Promise.all([import('./world/world.js'),import('three')]);loading.mark(.3);
    let ready=0;const part=promise=>promise.then(v=>{loading.mark(.3+ ++ready*.1);return v});
    const loader=new TextureLoader();
    const [portrait,worn]=await Promise.all([part(loader.loadAsync('/assets/portrait/portrait-bare.webp')),part(loader.loadAsync('/assets/portrait/portrait-cut.webp')),part(document.fonts.load('900 100px "Anybody Variable"')),part(document.fonts.load('700 100px "Anybody Variable"'))]);
    const made=createWorld({canvas:$('#world'),portrait,worn,featured,onPortal:onFrame,
      onLost(){motion.disabled=true;leave()},onRestored(){motion.disabled=false;sync()}});
    made.setTint(frame.current.tint,frame.current.solid);made.setTheme(theme.name);loading.mark(.8);await made.warm();loading.mark(.95);
    made.setTint(frame.current.tint,frame.current.solid);new ResizeObserver(measure).observe($('#main'));
    if(import.meta.env.DEV)window.__world=made;
    return made;
  })().catch(error=>{making=null;throw error});
}
async function sync(){
  if(!wanted()){if(live())leave();return}
  if(live())return;
  try{
    const made=await makeWorld();if(live()||!wanted())return;
    const spot=whereabouts();world=made;html.classList.add('live');fitCards();world.layout();
    smooth(true);lenis.resize();if($('dialog[open]'))lenis.stop();returnTo(spot);world.refresh();world.setStopped(false);
    requestAnimationFrame(()=>requestAnimationFrame(()=>html.classList.add('ready')));
  }catch(error){console.warn('Showing the still version of the page.',error);motion.checked=false;if(live())leave()}
}
function leave(){
  const spot=whereabouts();world?.setStopped(true);smooth(false);html.classList.remove('live','ready','flowing','bar-away','can-grab');delete html.dataset.world;cleared();returnTo(spot);barWorld();
}
motion.checked=!calm.matches;
motion.addEventListener('change',()=>{if(motion.checked&&!roomy())toast('The 3D version needs a taller window');sync()});
calm.addEventListener('change',event=>{motion.checked=!event.matches;sync()});
let width=innerWidth;addEventListener('resize',()=>{
  // Phone toolbars and keyboards change only the height; ignore those.
  if(innerWidth===width&&matchMedia('(pointer:coarse)').matches)return;width=innerWidth;
  if(live()!==wanted())sync();else if(live()){lensed.forEach(e=>{e.style.transform=e.style.width=''});fitCards();world.layout();lenis?.resize()}
});

/* ---------- Arriving ---------- */
history.scrollRestoration='manual';
addEventListener('pagehide',()=>{try{sessionStorage.setItem('saikat-place',JSON.stringify(whereabouts()))}catch{}});
let saved=null;try{if(performance.getEntriesByType('navigation')[0]?.type!=='navigate')saved=JSON.parse(sessionStorage.getItem('saikat-place'))}catch{}
if(saved)returnTo(saved);else openFromHash();
let moved=false;for(const type of ['wheel','touchmove','keydown','pointerdown'])addEventListener(type,()=>{moved=true},{once:true,passive:true});
// On a very slow connection, show the still version; the 3D joins when it is ready.
setTimeout(()=>loading.finish(),9000);
sync().then(()=>{loading.finish();if(!live()||moved)return;if(saved)returnTo(saved);else if(location.hash&&!location.hash.startsWith('#project-'))openFromHash()});
