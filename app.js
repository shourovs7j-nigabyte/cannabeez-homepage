const strains=[{name:'PURPLE KUSH',color:'#a28ad9',rgb:'162,138,217',hue:0},{name:'OG KUSH',color:'#8faf8e',rgb:'143,175,142',hue:110},{name:'BUBBA KUSH',color:'#79b4bd',rgb:'121,180,189',hue:190},{name:'PINK KUSH',color:'#dd99af',rgb:'221,153,175',hue:300},{name:'HINDU KUSH',color:'#d3b682',rgb:'211,182,130',hue:65},{name:'MASTER KUSH',color:'#bd8a73',rgb:'189,138,115',hue:35}];
let current=0;const range=document.querySelector('#strain-range');const title=document.querySelector('#strain-title');const products=document.querySelector('#products');
const hero=document.querySelector('#collection');
const scene=document.createElement('div');scene.className='scroll-scene';hero.before(scene);scene.appendChild(hero);
let scrollStep=0,sceneStart=0,scrollFrame=0;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const pouches=strains.map((strain,index)=>{const pack=document.createElement('div');pack.className='pack offstage';pack.dataset.strain=String(index);pack.style.setProperty('--pouch-hue',strain.hue+'deg');const image=document.createElement('img');image.src='cannabeez-pouch-generic.png';image.alt=`Cannabeez ${strain.name} single bud zip pouch concept`;image.draggable=false;pack.appendChild(image);return pack;});
products.replaceChildren(...pouches);
function selectStrain(index){
  const previous=current;current=Math.max(0,Math.min(strains.length-1,index));const strain=strains[current];
  document.documentElement.style.setProperty('--accent',strain.color);document.documentElement.style.setProperty('--rgb',strain.rgb);
  title.innerHTML=strain.name.split(' ').join('<br>');range.value=current;document.querySelector('#current-number').textContent=String(current+1).padStart(2,'0');
  pouches.forEach((pack,i)=>{let offset=(i-current+strains.length)%strains.length;if(offset>2)offset-=strains.length;const slot=({0:'center',1:'right',2:'far-right','-1':'left','-2':'far-left'})[offset]||'offstage';const entering=pack.classList.contains('offstage')&&slot!=='center';if(entering)pack.style.transition='none';pack.className='pack '+slot;pack.setAttribute('aria-hidden',String(offset!==0));pack.querySelector('img').id=offset===0?'hero-product':'';if(entering){void pack.offsetWidth;requestAnimationFrame(()=>pack.style.transition='');}});
  document.querySelectorAll('.product-card').forEach((card,i)=>card.setAttribute('aria-pressed',String(i===current)));
  const cue=document.querySelector('.hero-bottom a');cue.innerHTML=current===strains.length-1?'SCROLL TO DISCOVER <span>↓</span>':'SCROLL TO CHANGE POUCH <span>↕</span>';
  if(previous!==current)document.dispatchEvent(new CustomEvent('pouch:change'));
}
function measureScene(){
  const heroHeight=hero.clientHeight;
  scrollStep=Math.max(340,heroHeight*.72);
  scene.style.height=`${heroHeight+(strains.length-1)*scrollStep}px`;
  sceneStart=scene.getBoundingClientRect().top+window.scrollY;
  updateFromScroll();
}
function updateFromScroll(){
  scrollFrame=0;
  const progress=(window.scrollY-sceneStart)/scrollStep;
  const position=Math.max(0,Math.min(strains.length-1,progress));
  const next=Math.round(position);
  if(next!==current)selectStrain(next);
  document.querySelector('.nav').classList.toggle('on-scene',progress>=0&&progress<=strains.length-1);
  hero.dispatchEvent(new CustomEvent('pouch:progress',{detail:position}));
}
function goToStrain(index,behavior=reducedMotion.matches?'instant':'smooth'){const next=(index+strains.length)%strains.length;window.scrollTo({top:sceneStart+next*scrollStep,behavior});}
document.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateFromScroll);},{passive:true});window.addEventListener('resize',measureScene);
document.querySelector('.prev').addEventListener('click',()=>goToStrain(current-1));document.querySelector('.next').addEventListener('click',()=>goToStrain(current+1));range.addEventListener('input',event=>goToStrain(Number(event.target.value),'instant'));
let touchStart;products.addEventListener('touchstart',event=>touchStart={x:event.changedTouches[0].screenX,y:event.changedTouches[0].screenY},{passive:true});products.addEventListener('touchend',event=>{const delta=event.changedTouches[0].screenX-touchStart.x;const vertical=event.changedTouches[0].screenY-touchStart.y;if(Math.abs(delta)>50&&Math.abs(delta)>Math.abs(vertical))goToStrain(current+(delta<0?1:-1));},{passive:true});
selectStrain(0);measureScene();
const grid=document.querySelector('#lineup-grid');strains.forEach((s,i)=>{const button=document.createElement('button');button.className='product-card';button.style.setProperty('--hue',s.hue+'deg');button.setAttribute('aria-pressed',String(i===0));button.setAttribute('aria-label',`View ${s.name} packaging concept`);button.innerHTML=`<span class="card-index">0${i+1} / CANNABEEZ</span><img src="cannabeez-pouch-generic.png" alt="${s.name} packaging color concept" loading="lazy"><h3>${s.name}</h3><p>ONE BUD. ONE ZIP.</p><span class="card-arrow">↗</span>`;button.addEventListener('click',()=>{goToStrain(i);});grid.appendChild(button);});
const menu=document.querySelector('#menu'),toggle=document.querySelector('#menu-toggle');function closeMenu(){menu.hidden=true;toggle.setAttribute('aria-expanded','false');document.body.style.overflow='';}toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));document.body.style.overflow=open?'hidden':'';if(open)menu.querySelector('a').focus();});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();toggle.focus();}if(!menu.hidden&&e.key==='Tab'){const links=[toggle,...menu.querySelectorAll('a')];const first=links[0],last=links[links.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
const details=[{symbol:'1',tag:'INDIVIDUALLY WRAPPED',title:'A BUD.<br>OF ITS OWN.',body:'One bud in each pouch. Every piece gets its own space, with individual packaging at the heart of the Cannabeez concept.'},{symbol:'ZIP',tag:'OPEN. CLOSE. REPEAT.',title:'SMALL ZIP.<br>BIG IDEA.',body:'A resealable zip pouch, made for the individual bud format. A simple packaging idea, with every detail considered.'},{symbol:'6',tag:'DIFFERENT BY NATURE',title:'SAME FAMILY.<br>OWN CHARACTER.',body:'Different kinds of kush, brought together in one collection. Each concept has its own color, with the same Cannabeez identity.'}];document.querySelectorAll('[data-detail]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.detail),d=details[i];document.querySelector('#detail-symbol').textContent=d.symbol;document.querySelector('#detail-symbol').style.fontSize=i===1?'110px':'';document.querySelector('#detail-title').innerHTML=d.title;document.querySelector('#detail-tag').textContent=d.tag;document.querySelector('#detail-body').textContent=d.body;document.querySelectorAll('[data-detail]').forEach((x,j)=>{x.classList.toggle('active',i===j);x.setAttribute('aria-pressed',String(i===j));});document.querySelectorAll('.detail-progress i').forEach((x,j)=>x.style.background=i===j?'var(--accent)':'#333');}));
document.querySelectorAll('.faq details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('.faq details').forEach(other=>{if(other!==d)other.open=false;});}));document.querySelector('#newsletter').addEventListener('submit',e=>{e.preventDefault();document.querySelector('#form-note').textContent='Thanks for exploring Cannabeez. This preview does not collect email addresses.';document.querySelector('#email').value='';});
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target);}}),{threshold:.1});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
// Reference sound design: reveal effects on product and section transitions.
// The first gesture unlocks audio; scrolling alone may be blocked by the browser.
const soundButton=document.querySelector('#sound');
const soundLabel=document.querySelector('#sound-label');
const soundFiles={change:'pouch-reveal.mp3',enter:'section-enter.mp3',section:'section-reveal.mp3',click:'interface-click.mp3'};
const soundBytes=Object.fromEntries(Object.entries(soundFiles).map(([name,url])=>[name,fetch(url).then(response=>{if(!response.ok)throw new Error('Sound unavailable');return response.arrayBuffer();}).catch(()=>null)]));
let soundContext,soundMaster,soundWanted=true,soundReady=false,queuedSound=null;
const soundBuffers=new Map(),activeSounds=new Set();
function updateSoundControl(){
  const playing=soundWanted&&soundContext?.state==='running';
  soundButton.dataset.audioState=!soundWanted?'muted':playing?'enabled':'waiting';
  soundButton.setAttribute('aria-pressed',String(playing));
  soundButton.setAttribute('aria-label',playing?'Mute sound effects':'Enable sound effects');
  soundButton.title=playing?'Sound effects on — click to mute':'Click to enable the reveal sounds';
  soundLabel.textContent=playing?'SOUND ON':soundWanted?'ENABLE SOUND':'SOUND OFF';
}
function playSound(name,volume=1){
  if(!soundWanted||!soundContext||soundContext.state!=='running')return;
  if(!soundBuffers.has(name)){queuedSound={name,volume};return;}
  const source=soundContext.createBufferSource(),level=soundContext.createGain();
  source.buffer=soundBuffers.get(name);level.gain.value=volume;
  source.connect(level).connect(soundMaster);activeSounds.add(source);
  source.onended=()=>{activeSounds.delete(source);source.disconnect();level.disconnect();soundButton.dataset.lastSoundEnded=name;};
  source.start();soundButton.dataset.lastSound=name;soundButton.dataset.playedCount=String(Number(soundButton.dataset.playedCount||0)+1);
}
function initializeSounds(){
  if(soundContext)return;
  soundContext=new(window.AudioContext||window.webkitAudioContext)();
  soundMaster=soundContext.createGain();soundMaster.gain.value=.5;soundMaster.connect(soundContext.destination);
  soundContext.addEventListener('statechange',updateSoundControl);
  Promise.all(Object.entries(soundBytes).map(async([name,bytes])=>{try{const data=await bytes;if(data)soundBuffers.set(name,await soundContext.decodeAudioData(data));}catch{}})).then(()=>{soundReady=true;soundButton.dataset.loadedSounds=String(soundBuffers.size);if(queuedSound){const pending=queuedSound;queuedSound=null;playSound(pending.name,pending.volume);}});
}
function unlockSound(){
  if(!soundWanted)return;
  try{initializeSounds();soundContext.resume().then(()=>{if(!soundWanted)return;soundMaster.gain.setTargetAtTime(document.hidden?0:.5,soundContext.currentTime,.03);updateSoundControl();}).catch(()=>updateSoundControl());}catch{soundWanted=false;updateSoundControl();}
}
soundButton.addEventListener('click',()=>{
  if(!soundWanted||soundContext?.state!=='running'){soundWanted=true;unlockSound();if(soundReady)playSound('enter',.65);else queuedSound={name:'enter',volume:.65};}
  else{soundWanted=false;queuedSound=null;soundMaster.gain.setTargetAtTime(0,soundContext.currentTime,.015);activeSounds.forEach(source=>{try{source.stop(soundContext.currentTime+.05);}catch{}});updateSoundControl();}
});
function gestureUnlock(event){if(event.target.closest?.('#sound')||!soundWanted)return;if(soundContext?.state!=='running')unlockSound();}
window.addEventListener('pointerdown',gestureUnlock,{capture:true,passive:true});
window.addEventListener('keydown',gestureUnlock,{capture:true});
window.addEventListener('touchstart',gestureUnlock,{capture:true,passive:true});
window.addEventListener('wheel',gestureUnlock,{passive:true});
document.addEventListener('pouch:change',()=>playSound('change',.9));
document.addEventListener('click',event=>{if(event.target.closest('.menu-button,.menu a,.contact-button,[data-detail],.faq summary'))playSound('click',.65);});
let lastSectionSound=0;
const soundSections=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting&&window.scrollY>100&&performance.now()-lastSectionSound>650){lastSectionSound=performance.now();playSound(entry.target.id==='one-bud'?'enter':'section',.65);}}},{threshold:.25,rootMargin:'-10% 0px -10% 0px'});
document.querySelectorAll('#one-bud,#details,.statement,#lineup,#faq').forEach(section=>soundSections.observe(section));
document.addEventListener('visibilitychange',()=>{if(soundContext&&soundMaster)soundMaster.gain.setTargetAtTime(!document.hidden&&soundWanted?.5:0,soundContext.currentTime,.04);});
updateSoundControl();



