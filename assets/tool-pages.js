/* Tool pages: trust chips in hero + staggered reveal. No data sent or stored. */
(function(){
  var hero=document.querySelector('.subHero');
  if(hero&&!hero.querySelector('.tpChips')){
    var chips=document.createElement('div');chips.className='tpChips';
    chips.innerHTML='<span>✓ Official routes checked</span><span>₦0 to apply</span><span>Salary as stated</span><span>Deadline shown</span>';
    hero.appendChild(chips);
  }
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tag(){
    var els=document.querySelectorAll('.subPage .rmCard,.subPage .rmJob,.subPage .intelCard,.subPage .intelStat,.subPage .empCard,.subPage .checkItem,.subPage .rmFilters,.subPage .rmForm,.subPage .privacyProse');
    els.forEach(function(el,i){
      if(el.classList.contains('tpReveal'))return;
      el.classList.add('tpReveal');
      el.style.transitionDelay=Math.min(i%9,8)*55+'ms';
      if(reduce||!('IntersectionObserver' in window)){el.classList.add('tpIn');return;}
      io.observe(el);
    });
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('tpIn');io.unobserve(e.target);}});
  },{threshold:.08}):null;
  tag();
  /* dynamic result cards render after data loads: re-tag on DOM changes, debounced */
  var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(tag,120);})
    .observe(document.querySelector('.subPage')||document.body,{childList:true,subtree:true});
})();
