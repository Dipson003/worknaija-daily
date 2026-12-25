(function(){
 const greetings={en:'Current listings with source and checked date.',pcm:'Jobs with source and checked date. Apply free.',yo:'Ẹ n lẹ. Iṣẹ́ tí a ti ṣàyẹ̀wò, láìsí owó ìforúkọsílẹ̀.',ha:'Sannu. Aiki na gaskiya, babu kuɗin nema.',ig:'Nnọọ. Ezigbo ọrụ, enweghị ụgwọ itinye akwụkwọ.'};
 const lang=(localStorage.getItem('wn-lang')||localStorage.getItem('worknaija-lang')||'en').slice(0,2);
 const hero=document.querySelector('.hero>div'); if(hero){const g=document.createElement('div');g.className='wnGreeting';g.innerHTML='<i></i><span></span>';g.querySelector('span').textContent=greetings[lang]||greetings.en;hero.prepend(g);}
 const main=document.getElementById('home'); if(!main)return;
 const passport=document.createElement('section');passport.className='wnPassport';passport.setAttribute('aria-label','How WorkNaija listings are checked');
 passport.innerHTML=`<div><small>HOW EACH LISTING IS CHECKED</small><h2>Source, date and deadline on the card.</h2><p>Open a listing to see the employer source and the details copied from the advert.</p></div>
 <div class="wnStamp"><b>Official route</b><span>Employer careers page or trusted ATS</span></div>
 <div class="wnStamp"><b>₦0 to apply</b><span>Fee, BVN or OTP request means stop</span></div>
 <div class="wnStamp"><b>Salary as stated</b><span>Pay copied from the advert, or marked not stated</span></div>
 <div class="wnStamp"><b>Licence and NYSC</b><span>Requirements copied where the advert states them</span></div>`;
 const cats=document.getElementById('categories'); main.insertBefore(passport,cats||main.children[1]);
 const journey=document.createElement('section');journey.className='wnJourney';journey.id='journey';
 journey.innerHTML=`<div class="wnJourneyHead"><div><p class="eyebrow">Saved jobs</p><h2>Save a listing to read again.</h2></div><p>Saved jobs stay in this browser. They are not synced and WorkNaija does not track your application.</p></div>
 <div class="wnTrack">
 <article class="wnStep"><i>⌕</i><b>Search</b><span>Search by profession, city, remote or relocation.</span><em>Current listings</em></article>
 <article class="wnStep"><i>♥</i><b>Save</b><span>Keep a listing in this browser.</span><em>Saved on device</em></article>
 <article class="wnStep"><i>✓</i><b>Apply</b><span>Leave through the official employer route.</span><em>₦0 application fee</em></article>
 <article class="wnStep"><i>◉</i><b>Check</b><span>Read salary, deadline, NYSC and licence wording.</span><em>Before you apply</em></article>
 <article class="wnStep"><i>✦</i><b>Prepare</b><span>CV review and no-face interview practice.</span><em>Free basic options</em></article></div>`;
 const intent=document.querySelector('.intentPaths'); main.insertBefore(journey,intent||null);
 const toast=document.createElement('div');toast.className='wnToast';toast.setAttribute('role','status');document.body.appendChild(toast);
 document.addEventListener('click',e=>{const b=e.target.closest('.saveJob,.jobSave,[data-save],button[aria-label*="Save"]');if(!b)return;b.classList.remove('wnPop');void b.offsetWidth;b.classList.add('wnPop');toast.textContent='Saved in this browser.';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200);});
 const nav=[...document.querySelectorAll('.mobileBottomNav a')];const setActive=()=>{let current=nav[0];nav.forEach(a=>{const id=(a.getAttribute('href')||'').split('#')[1];const el=id&&document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.45)current=a;});nav.forEach(a=>a.classList.toggle('active',a===current));};addEventListener('scroll',setActive,{passive:true});setActive();
})();
