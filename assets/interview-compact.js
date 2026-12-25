// Compact interview: open folded sections from anchor links; bring feedback into view on phones.
(function(){
  function openHash(){
    var id=(location.hash||'').slice(1); if(!id) return;
    var el=document.getElementById(id);
    if(el && el.tagName==='DETAILS'){ el.open=true; }
  }
  window.addEventListener('hashchange',openHash); openHash();
  document.querySelectorAll('a[href="#packages"],a[href="#request"]').forEach(function(a){
    a.addEventListener('click',function(){
      var el=document.querySelector(a.getAttribute('href'));
      if(el && el.tagName==='DETAILS') el.open=true;
    });
  });
  var fb=document.getElementById('feedbackBtn');
  if(fb) fb.addEventListener('click',function(){
    setTimeout(function(){
      var panel=document.querySelector('.ivFeedbackPanel');
      if(panel && window.innerWidth<=900) panel.scrollIntoView({behavior:'smooth',block:'start'});
    },60);
  });
})();
