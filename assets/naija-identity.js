(function(){
 const main=document.getElementById('home'); if(!main)return;
 const passport=document.createElement('section');passport.className='wnPassport';passport.setAttribute('aria-label','How WorkNaija listings are checked');
 passport.innerHTML=`<div><small>HOW EACH LISTING IS CHECKED</small><h2>Details inside each listing.</h2><p>Open a listing to see the employer, source, pay, deadline and requirements copied from the advert.</p></div>
 <div class="wnStamp"><b>Official route</b><span>Employer careers page or trusted ATS</span></div>
 <div class="wnStamp"><b>Free to apply</b><span>Fee, BVN or OTP request means stop</span></div>
 <div class="wnStamp"><b>Salary as stated</b><span>Pay copied from the advert, or marked not stated</span></div>
 <div class="wnStamp"><b>Licence and NYSC</b><span>Requirements copied where the advert states them</span></div>`;
 const cats=document.getElementById('categories'); main.insertBefore(passport,cats||main.children[1]);
 const toast=document.createElement('div');toast.className='wnToast';toast.setAttribute('role','status');document.body.appendChild(toast);
 document.addEventListener('click',e=>{const b=e.target.closest('.saveJob,.jobSave,[data-save],button[aria-label*="Save"]');if(!b)return;b.classList.remove('wnPop');void b.offsetWidth;b.classList.add('wnPop');toast.textContent='Saved in this browser.';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200);});
 const nav=[...document.querySelectorAll('.mobileBottomNav a')];const setActive=()=>{let current=nav[0];nav.forEach(a=>{const id=(a.getAttribute('href')||'').split('#')[1];const el=id&&document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.45)current=a;});nav.forEach(a=>a.classList.toggle('active',a===current));};addEventListener('scroll',setActive,{passive:true});setActive();
})();
