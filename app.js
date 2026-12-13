const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('nav');toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);toggle.textContent=open?'Close':'Menu'});document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle.setAttribute('aria-expanded','false');nav.classList.remove('open');toggle.textContent='Menu'}});

const supporters = document.querySelector('.supporters');
if (supporters) {
 const control = supporters.querySelector('.motion-toggle');
 const viewport = supporters.querySelector('.mosaic-viewport');
 const track = supporters.querySelector('.mosaic-track');
 const original = track.querySelector('.mosaic-group');
 const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
 let paused = false;

 function layoutMosaic() {
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  const distance = original.getBoundingClientRect().width + gap;
  if (distance <= 0) return;
  // Keep the viewport filled throughout one complete group-length of movement.
  const copies = Math.max(2, Math.ceil(viewport.clientWidth / distance) + 1);
  while (track.children.length < copies) {
   const clone = original.cloneNode(true);
   clone.setAttribute('aria-hidden', 'true');
   clone.querySelectorAll('img').forEach(image => image.alt = '');
   track.appendChild(clone);
  }
  while (track.children.length > copies) track.lastElementChild.remove();
  track.style.setProperty('--loop-distance', `${distance}px`);
  supporters.classList.add('mosaic-ready');
 }

 function update() {
  supporters.classList.toggle('paused', paused);
  control.textContent = paused ? 'Play' : 'Pause';
  control.setAttribute('aria-pressed', String(paused));
  control.setAttribute('aria-label', paused ? 'Play photo mosaic' : 'Pause photo mosaic');
  control.hidden = reduced.matches;
 }
 control.addEventListener('click', () => { paused = !paused; update(); });
 reduced.addEventListener('change', update);
 window.addEventListener('resize', layoutMosaic, { passive: true });
 layoutMosaic();
 update();
}
