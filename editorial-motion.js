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

const allMotion = $$('video[data-motion]'); allMotion.forEach(v=>v.addEventListener('error',()=>{if(v.getAttribute('src')){v.dataset.failed='true';v.removeAttribute('src');v.load();}})); let motionPaused=reduce||!!navigator.connection?.saveData; const motionToggle=$('.motion-toggle');const visibleMotion=new Set();
function motionUpdate(){allMotion.forEach(v=>{const eligible=!v.dataset.failed&&visibleMotion.has(v)&&!document.hidden&&!motionPaused&&!viewer.open&&v.getBoundingClientRect().width>0&&!v.closest('.site-ready');if(eligible){if(!v.getAttribute('src')){v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='metadata';v.src=v.dataset.motion;}if(v.paused)v.play().catch(()=>{});}else v.pause()});if(motionToggle){motionToggle.setAttribute('aria-pressed',String(motionPaused));motionToggle.setAttribute('aria-label',motionPaused?'Play all autoplay videos':'Pause all autoplay videos');motionToggle.innerHTML=motionPaused?'<span aria-hidden="true">▶</span> Play film':'<span aria-hidden="true">Ⅱ</span> Pause film'}}
if('IntersectionObserver'in window){const m=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting&&e.intersectionRatio>.05)visibleMotion.add(e.target);else visibleMotion.delete(e.target)});motionUpdate()},{threshold:[0,.06,.25]});allMotion.forEach(v=>m.observe(v));}else{allMotion.forEach(v=>visibleMotion.add(v));motionUpdate()}
motionToggle?.addEventListener('click',()=>{motionPaused=!motionPaused;motionUpdate()});document.addEventListener('visibilitychange',motionUpdate);viewer.addEventListener('close',motionUpdate);document.addEventListener('click',e=>{if(e.target.closest('[data-film],[data-image]'))motionUpdate()});motionUpdate();
// Synchronized checkerboard transitions on the cut points of the single collage film.
const montage=$('.collage-film'), tiles=$$('.tile-transition span');let frame=0, lastTileState=false;
function tileFlow(){
 frame=0;if(!montage||montage.paused||motionPaused||document.hidden||reduce)return;
 const t=montage.currentTime%4;
 const phase=t>3.55?(t-3.55)/.9:t<.45?(t+.45)/.9:-1;
 if(phase>=0){lastTileState=true;tiles.forEach((el,i)=>{
   const stagger=((i%8)*.021+(Math.floor(i/8)%2)*.029+((i*13)%5)*.017);
   let x=Math.max(0,Math.min(1,(phase-stagger)/.7));
   let alpha=x<.44?Math.min(1,x/.44):Math.max(0,(1-x)/.56);
   el.style.opacity=String(alpha);el.style.transform='scale('+(.68+.32*alpha)+')';
 });}else if(lastTileState){lastTileState=false;tiles.forEach(el=>{el.style.opacity='0';el.style.transform='scale(1)'})}
 frame=requestAnimationFrame(tileFlow);
}
function startTiles(){if(!frame&&!reduce)frame=requestAnimationFrame(tileFlow)}
montage?.addEventListener('play',startTiles);montage?.addEventListener('playing',startTiles);
montage?.addEventListener('pause',()=>{cancelAnimationFrame(frame);frame=0;tiles.forEach(el=>{el.style.opacity='0';el.style.transform='scale(1)'})});
const websiteFrame=$('.live-website-screen iframe'),siteWindow=$('.live-website-window'),screen=$('.live-website-screen');const siteButton=$('.site-load');const siteExpand=$('.site-expand');
function loadSite(){if(!websiteFrame||websiteFrame.dataset.loaded)return;websiteFrame.dataset.loaded='true';websiteFrame.addEventListener('load',()=>{screen.classList.add('site-ready');motionUpdate()},{once:true});websiteFrame.src=websiteFrame.dataset.site;siteButton.textContent='Opening live website…'}
siteButton?.addEventListener('click',loadSite);if('IntersectionObserver'in window&&screen){const o=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>.12)){loadSite();o.disconnect()}},{threshold:[0,.15]});o.observe(screen)}else if(screen)loadSite();
function toggleSiteExpand(force){const current=siteWindow.classList.contains('is-expanded'),expanded=typeof force==='boolean'?force:!current;siteWindow.classList.toggle('is-expanded',expanded);document.body.style.overflow=expanded?'hidden':'';siteExpand.textContent=expanded?'×':'⤢';siteExpand.setAttribute('aria-label',expanded?'Collapse embedded website':'Expand embedded website');if(expanded)loadSite()}
siteExpand?.addEventListener('click',()=>toggleSiteExpand());document.addEventListener('keydown',e=>{if(e.key==='Escape'&&siteWindow?.classList.contains('is-expanded'))toggleSiteExpand(false)});
const progress=$('.scroll-progress');let ticking=false;function updateProgress(){const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+Math.min(1,Math.max(0,max?scrollY/max:0))+')';ticking=false;}
window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(updateProgress)}},{passive:true});window.addEventListener('resize',updateProgress);updateProgress();
const nav=$$('.site-nav nav a');if('IntersectionObserver'in window){const o=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){nav.forEach(a=>a.removeAttribute('aria-current'));const a=nav.find(a=>a.getAttribute('href')==='#'+e.target.id);a?.setAttribute('aria-current','location')}}},{rootMargin:'-20% 0px -65% 0px',threshold:0});$$('section[id]').forEach(el=>o.observe(el));}
})();
