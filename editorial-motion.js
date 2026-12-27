(()=>{'use strict';document.documentElement.classList.add('js');
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const menu=$('#menu'), mt=$('.menu-trigger');let menuOpen=false;
function setMenu(open){menuOpen=open;menu.hidden=!open;mt.setAttribute('aria-expanded',String(open));mt.querySelector('span').textContent=open?'−':'+';document.body.style.overflow=open?'hidden':''}
mt.addEventListener('click',()=>setMenu(!menuOpen));$$('#menu a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){setMenu(false);mt.focus()}});
const viewer=$('#viewer'), media=$('#viewer-media'), title=$('#viewer-title');let opener=null;
function openViewer(button){opener=button;title.textContent=button.dataset.title||'Media';media.replaceChildren();const node=document.createElement(button.dataset.film?'video':'img');if(button.dataset.film){node.src=button.dataset.film;node.controls=true;node.playsInline=true;node.muted=true;node.preload='auto';node.addEventListener('error',()=>{const p=document.createElement('p');p.textContent='The film could not be loaded. ';const a=document.createElement('a');a.href=button.dataset.film;a.textContent='Open original film ↗';a.target='_blank';a.rel='noopener';p.append(a);media.replaceChildren(p)},{once:true})}else{node.src=button.dataset.image;node.alt=button.dataset.title||'Campaign creative'}media.append(node);viewer.showModal();document.body.style.overflow='hidden';if(node.tagName==='VIDEO')node.play().catch(()=>{});}
document.addEventListener('click',e=>{const btn=e.target.closest('[data-film],[data-image]');if(btn){openViewer(btn)}});
$('#close-viewer').addEventListener('click',()=>viewer.close());viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});viewer.addEventListener('close',()=>{media.replaceChildren();document.body.style.overflow='';opener?.focus()});
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');revealObserver.unobserve(e.target)}}),{threshold:.1}):null;
$$('.reveal').forEach(el=>revealObserver&&!reduce?revealObserver.observe(el):el.classList.add('seen'));

// Native videos use early metadata loading, then play only while visible.
const allMotion=$$('video[data-motion]'), montage=$('.collage-film'), motionToggle=$('.motion-toggle'), soundtrack=$('.hero-score'), soundToggle=$('.sound-toggle');
let motionPaused=reduce||!!navigator.connection?.saveData,soundOn=!motionPaused,soundBlocked=false,soundStarting=false,soundAttempt=0;
const near=new Set(),visibleMotion=new Set(),attempts=new WeakMap(),retryTimers=new WeakMap();
const mobile=matchMedia('(max-width:560px)');
if(montage&&mobile.matches&&montage.dataset.mobilePoster)montage.poster=montage.dataset.mobilePoster;
function chooseSource(v){return mobile.matches&&v.dataset.mobileMotion?v.dataset.mobileMotion:v.dataset.motion}
function prepare(v,urgent=false){
 if(v.dataset.failed||v.closest('.site-ready'))return;
 if(v.dataset.mobilePoster&&mobile.matches)v.poster=v.dataset.mobilePoster;
 v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;
 const src=chooseSource(v);
 if(v.getAttribute('src')!==src){v.preload=urgent?'auto':'metadata';v.src=src;v.load()}
 else if(urgent)v.preload='auto';
}
function heroInView(){
 if(!montage||!visibleMotion.has(montage))return false;
 const r=montage.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width>0;
}
function renderSound(){
 if(!soundtrack||!soundToggle)return;
 const active=soundOn&&!soundBlocked&&!soundtrack.paused;
 soundToggle.setAttribute('aria-pressed',String(active));
 soundToggle.setAttribute('aria-label',active?'Mute background music':'Enable background music');
 soundToggle.innerHTML=active?'<span aria-hidden="true">♪</span> Sound off':'<span aria-hidden="true">♪</span> Sound on';
}
function pauseScore(){
 if(!soundtrack)return;
 if(soundStarting||!soundtrack.paused){++soundAttempt;soundStarting=false;soundtrack.pause()}
}
function updateSound(gesture=false){
 if(!soundtrack||!soundToggle)return;
 const eligible=soundOn&&!motionPaused&&!document.hidden&&!viewer.open&&heroInView();
 const playing=eligible&&(gesture||(!montage.paused&&montage.readyState>=2));
 if(!playing){pauseScore();renderSound();return}
 if(gesture)soundBlocked=false;
 if(!soundBlocked&&(gesture||!soundStarting)&&soundtrack.paused){
  const request=++soundAttempt;soundStarting=true;
  soundtrack.play().then(()=>{if(request!==soundAttempt)return;soundStarting=false;soundBlocked=false;if(!soundOn||motionPaused||document.hidden||viewer.open||!heroInView())pauseScore();renderSound()}).catch(err=>{if(request!==soundAttempt)return;soundStarting=false;if(err?.name==='NotAllowedError'||err?.name==='NotSupportedError')soundBlocked=true;renderSound()});
 }
 renderSound();
}
function motionUpdate(){
 for(const v of allMotion){
  const eligible=visibleMotion.has(v)&&!document.hidden&&!motionPaused&&!viewer.open&&!v.closest('.site-ready')&&v.getBoundingClientRect().width>0;
  if(eligible&&!v.dataset.failed){
   prepare(v,true);v.autoplay=true;
   if(v.paused)v.play().catch(()=>{});
  }else{v.autoplay=false;v.pause();if(near.has(v)&&!motionPaused&&!document.hidden&&!viewer.open)prepare(v,false)}
 }
 if(motionToggle){motionToggle.setAttribute('aria-pressed',String(motionPaused));motionToggle.setAttribute('aria-label',motionPaused?'Play autoplay videos':'Pause autoplay videos');motionToggle.innerHTML=motionPaused?'<span aria-hidden="true">▶</span> Play film':'<span aria-hidden="true">Ⅱ</span> Pause film'}
 updateSound();
}
function retry(v){
 if(!visibleMotion.has(v)||document.hidden||motionPaused||viewer.open||retryTimers.has(v))return;
 const count=attempts.get(v)||0;
 if(count>=2){v.dataset.failed='true';v.closest('.film-button')?.classList.add('failed');return}
 attempts.set(v,count+1);
 retryTimers.set(v,setTimeout(()=>{retryTimers.delete(v);if(!visibleMotion.has(v)||document.hidden||motionPaused)return;v.removeAttribute('src');prepare(v,true);v.play().catch(()=>{})},800+count*1000));
}
allMotion.forEach(v=>{
 v.addEventListener('error',()=>{if(v.getAttribute('src'))retry(v)});
 v.addEventListener('playing',()=>{attempts.set(v,0);delete v.dataset.failed;v.closest('.film-button')?.classList.remove('failed');v.closest('.film-button')?.classList.add('video-playing');if(v===montage)updateSound()});
 v.addEventListener('pause',()=>{if(v===montage)updateSound()});
 v.addEventListener('canplay',()=>{if(visibleMotion.has(v)&&!motionPaused&&!document.hidden&&!viewer.open&&!v.closest('.site-ready')&&v.paused)v.play().catch(()=>{})});
});
if(montage&&!motionPaused){visibleMotion.add(montage);near.add(montage);prepare(montage,true)}
if('IntersectionObserver'in window){
 const pre=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){near.add(e.target);if(!motionPaused&&!document.hidden)prepare(e.target,false)}else near.delete(e.target)}},{rootMargin:'620px 260px',threshold:0});
 const m=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&e.intersectionRatio>.04){visibleMotion.add(e.target);if(e.target.dataset.failed){delete e.target.dataset.failed;attempts.set(e.target,0);e.target.removeAttribute('src')}}else visibleMotion.delete(e.target)}motionUpdate()},{threshold:[0,.05,.3]});
 allMotion.forEach(v=>{pre.observe(v);m.observe(v)});
 // Eating Monk films preload while the visitor approaches the gallery, without playing off-screen.
 const earlyEating=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&!motionPaused&&!document.hidden)prepare(e.target,true)},{rootMargin:'1200px 300px',threshold:0});
 $$('#eating .eating-media video[data-motion]').forEach(v=>earlyEating.observe(v));
}else allMotion.forEach(v=>{near.add(v);visibleMotion.add(v)});
motionToggle?.addEventListener('click',()=>{motionPaused=!motionPaused;motionUpdate()});
soundToggle?.addEventListener('click',()=>{
 if(soundOn&&!soundBlocked&&!soundtrack?.paused){soundOn=false;pauseScore();renderSound();return}
 soundOn=true;soundBlocked=false;if(motionPaused){motionPaused=false;motionUpdate()}
 updateSound(true);
});
// A fresh browser may require a trusted click, tap or keypress before any audible playback.
function unlockIntroSound(event){
 if(!event.isTrusted||!soundOn||motionPaused||document.hidden||viewer.open||!heroInView()||event.target?.closest?.('.sound-toggle'))return;
 if(soundBlocked||soundtrack?.paused)updateSound(true);
}
document.addEventListener('pointerup',unlockIntroSound,{passive:true});
document.addEventListener('touchend',unlockIntroSound,{passive:true});
document.addEventListener('click',unlockIntroSound,{passive:true});
document.addEventListener('keydown',event=>{if(!event.repeat&&event.key!=='Escape')unlockIntroSound(event)});
soundtrack?.addEventListener('playing',renderSound);
soundtrack?.addEventListener('pause',renderSound);
soundtrack?.addEventListener('error',()=>{soundBlocked=true;renderSound()});

montage?.addEventListener('waiting',()=>{pauseScore();renderSound()});
montage?.addEventListener('seeked',()=>updateSound());
mobile.addEventListener?.('change',()=>{if(montage){montage.poster=mobile.matches?montage.dataset.mobilePoster:'/assets/portfolio-fast/v7/home-wide.webp';montage.removeAttribute('src');motionUpdate()}});
document.addEventListener('visibilitychange',motionUpdate);viewer.addEventListener('close',motionUpdate);document.addEventListener('click',e=>{if(e.target.closest('[data-film],[data-image]'))motionUpdate()});motionUpdate();
// Scroll-snap controls and pointer-drag for desktop, native touch scrolling for mobile.
$$('.swipe-track').forEach(track=>{
 const controls=$$('[data-scroll-track="'+track.id+'"]');
 const sync=()=>controls.forEach(b=>{b.disabled=Number(b.dataset.direction)<0?track.scrollLeft<=2:track.scrollLeft>=track.scrollWidth-track.clientWidth-2});
 controls.forEach(b=>b.addEventListener('click',()=>{const card=track.firstElementChild;track.scrollBy({left:Number(b.dataset.direction)*(card.getBoundingClientRect().width+parseFloat(getComputedStyle(track).gap||0)),behavior:reduce?'auto':'smooth'})}));
 track.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync);sync();
 let drag=null, suppress=false;
 track.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag={x:e.clientX,scroll:track.scrollLeft,id:e.pointerId,moved:false}});
 track.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x;if(Math.abs(d)>6&&!drag.moved){drag.moved=true;track.classList.add('dragging');track.setPointerCapture(e.pointerId)}if(drag.moved){track.scrollLeft=drag.scroll-d;e.preventDefault()}});
 const finish=e=>{if(!drag)return;suppress=drag.moved;drag=null;track.classList.remove('dragging');if(track.hasPointerCapture(e.pointerId))track.releasePointerCapture(e.pointerId);if(suppress)setTimeout(()=>suppress=false,100)};
 track.addEventListener('pointerup',finish);track.addEventListener('pointercancel',finish);
 track.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();suppress=false}},true);
 track.addEventListener('keydown',e=>{if(e.target!==track||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();controls[e.key==='ArrowLeft'?0:1]?.click()});
});
const websiteFrame=$('.live-website-screen iframe'),siteWindow=$('.live-website-window'),screen=$('.live-website-screen');const siteButton=$('.site-load');const siteExpand=$('.site-expand');
function loadSite(){if(!websiteFrame||websiteFrame.dataset.loaded)return;websiteFrame.dataset.loaded='true';websiteFrame.addEventListener('load',()=>{screen.classList.add('site-ready');motionUpdate()},{once:true});websiteFrame.src=websiteFrame.dataset.site;siteButton.textContent='Opening live website…'}
siteButton?.addEventListener('click',loadSite);
function toggleSiteExpand(force){const current=siteWindow.classList.contains('is-expanded'),expanded=typeof force==='boolean'?force:!current;siteWindow.classList.toggle('is-expanded',expanded);document.body.style.overflow=expanded?'hidden':'';siteExpand.textContent=expanded?'×':'⤢';siteExpand.setAttribute('aria-label',expanded?'Collapse embedded website':'Expand embedded website');if(expanded)loadSite()}
siteExpand?.addEventListener('click',()=>toggleSiteExpand());document.addEventListener('keydown',e=>{if(e.key==='Escape'&&siteWindow?.classList.contains('is-expanded'))toggleSiteExpand(false)});
const progress=$('.scroll-progress');let ticking=false;function updateProgress(){const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+Math.min(1,Math.max(0,max?scrollY/max:0))+')';ticking=false;}
window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(updateProgress)}},{passive:true});window.addEventListener('resize',updateProgress);updateProgress();
const nav=$$('.site-nav nav a');if('IntersectionObserver'in window){const o=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){nav.forEach(a=>a.removeAttribute('aria-current'));const a=nav.find(a=>a.getAttribute('href')==='#'+e.target.id);a?.setAttribute('aria-current','location')}}},{rootMargin:'-20% 0px -65% 0px',threshold:0});$$('section[id]').forEach(el=>o.observe(el));}
})();

