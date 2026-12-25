(function(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Secondary sections reveal once; job text and body copy are never scroll-gated.
 const targets=document.querySelectorAll('.wnPassport,.wnJourney,.honestStats,.landingPaths,.cvPageAside .panel,.ivHeroCard');
 if(reduced||!('IntersectionObserver' in window)){targets.forEach(el=>el.classList.add('wnIn'));}
 else{
  targets.forEach(el=>el.classList.add('wnReveal'));
  const io=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('wnIn');io.unobserve(e.target);}});},{threshold:.18,rootMargin:'0px 0px -40px'});
  targets.forEach(el=>io.observe(el));
 }
 // Honest stats count once, from real values already in the page. Reduced motion: final value stays.
 const stats=document.querySelectorAll('#statJobs,#statCategories,#statEmployers');
 const count=el=>{const end=parseInt(el.textContent,10);if(!end||reduced)return;const t0=performance.now(),dur=900;
  const tick=t=>{const p=Math.min(1,(t-t0)/dur);el.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick);};
  requestAnimationFrame(tick);};
 if(stats.length&&'IntersectionObserver' in window&&!reduced){
  const sio=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){count(e.target);sio.unobserve(e.target);}});},{threshold:.5});
  stats.forEach(el=>sio.observe(el));
 }
 // CV match ring: sample honesty panel, inserted once in the aside.
 const aside=document.querySelector('.cvPageAside .panel');
 if(aside&&!document.querySelector('.wnMatch')){
  const m=document.createElement('div');m.className='wnMatch';
  m.innerHTML='<svg class="wnRing" viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="26"/><circle class="bar" cx="32" cy="32" r="26"/></svg><div><b>Honest keyword match</b><span>Sample ring. Muse shows matched and missing keywords, and never invents experience to raise the score.</span></div>';
  const before=aside.querySelector('.before');aside.insertBefore(m,before||null);
  if(reduced||!('IntersectionObserver' in window))m.classList.add('wnIn');
  else{const mio=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){m.classList.add('wnIn');mio.disconnect();}});},{threshold:.4});mio.observe(m);}
 }
 // Interview waveform follows the existing voice/text toggle; no recording is started here.
 const modeRow=document.querySelector('.modeRow');
 if(modeRow&&!document.querySelector('.wnWave')){
  const w=document.createElement('div');w.className='wnWave on';w.setAttribute('aria-hidden','true');
  w.innerHTML='<i></i>'.repeat(14);modeRow.after(w);
  const voice=document.getElementById('modeVoice'),text=document.getElementById('modeText');
  if(voice)voice.addEventListener('click',()=>w.classList.add('on'));
  if(text)text.addEventListener('click',()=>w.classList.remove('on'));
 }
})();
