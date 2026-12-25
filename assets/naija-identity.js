(function(){
 const greetings={en:'Welcome. Verified work, no wahala fee.',pcm:'How far? Real work, no application fee.',yo:'Ẹ n lẹ. Iṣẹ́ tí a ti ṣàyẹ̀wò, láìsí owó ìforúkọsílẹ̀.',ha:'Sannu. Aiki na gaskiya, babu kuɗin nema.',ig:'Nnọọ. Ezigbo ọrụ, enweghị ụgwọ itinye akwụkwọ.'};
 const lang=(localStorage.getItem('wn-lang')||localStorage.getItem('worknaija-lang')||'en').slice(0,2);
 const hero=document.querySelector('.hero>div'); if(hero){const g=document.createElement('div');g.className='wnGreeting';g.innerHTML='<i></i><span></span>';g.querySelector('span').textContent=greetings[lang]||greetings.en;hero.prepend(g);}
 const main=document.getElementById('home'); if(!main)return;
 const passport=document.createElement('section');passport.className='wnPassport';passport.setAttribute('aria-label','WorkNaija integrity passport');
 passport.innerHTML=`<div><small>WORKNAIJA INTEGRITY PASSPORT</small><h2>Checked before you apply.</h2><p>Not volume first. Truth first, every listing.</p></div>
 <div class="wnStamp"><b>Official route</b><span>Employer careers page or trusted ATS</span></div>
 <div class="wnStamp"><b>₦0 to apply</b><span>Fee, BVN or OTP request means stop</span></div>
 <div class="wnStamp"><b>Salary truth</b><span>Stated pay shown inside View job</span></div>
 <div class="wnStamp"><b>Licence clear</b><span>NYSC, TRCN, COREN and other gates upfront</span></div>`;
 const cats=document.getElementById('categories'); main.insertBefore(passport,cats||main.children[1]);
 const journey=document.createElement('section');journey.className='wnJourney';journey.id='journey';
 journey.innerHTML=`<div class="wnJourneyHead"><div><p class="eyebrow">Your job journey</p><h2>From search to offer, one clear path.</h2></div><p>Saved jobs and alerts bring you back. Tracker shows progress without pretending we control the employer.</p></div>
 <div class="wnTrack">
 <article class="wnStep"><i>⌕</i><b>Discover</b><span>Search by profession, city, remote or relocation.</span><em>27 verified today</em></article>
 <article class="wnStep"><i>♥</i><b>Save</b><span>Keep strong roles and see deadline warnings.</span><em>Saved on device</em></article>
 <article class="wnStep"><i>✓</i><b>Apply</b><span>Leave through the official employer route.</span><em>₦0 application fee</em></article>
 <article class="wnStep"><i>◉</i><b>Track</b><span>Saved, applied, interview, offer or closed.</span><em>Your progress, honestly</em></article>
 <article class="wnStep"><i>✦</i><b>Improve</b><span>Muse CV and no-face interview practice.</span><em>Free sample first</em></article></div>`;
 const intent=document.querySelector('.intentPaths'); main.insertBefore(journey,intent||null);
 const toast=document.createElement('div');toast.className='wnToast';toast.setAttribute('role','status');document.body.appendChild(toast);
 document.addEventListener('click',e=>{const b=e.target.closest('.saveJob,.jobSave,[data-save],button[aria-label*="Save"]');if(!b)return;b.classList.remove('wnPop');void b.offsetWidth;b.classList.add('wnPop');toast.textContent='Saved. We will keep the deadline in view.';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200);});
 const nav=[...document.querySelectorAll('.mobileBottomNav a')];const setActive=()=>{let current=nav[0];nav.forEach(a=>{const id=(a.getAttribute('href')||'').split('#')[1];const el=id&&document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.45)current=a;});nav.forEach(a=>a.classList.toggle('active',a===current));};addEventListener('scroll',setActive,{passive:true});setActive();
})();
