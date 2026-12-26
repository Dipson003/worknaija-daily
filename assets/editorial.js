/* Editorial pass helpers: salary controls appear only when stated-pay data can support them. */
(function(){
"use strict";
var jobs=(window.WORKNAIJA_JOBS||[]).filter(function(j){return !(j.deadline&&new Date(j.deadline+'T23:59:59+01:00')<new Date())});
var numeric=jobs.filter(function(j){return Number(j.salary)>0}).length;
var ready=numeric>=10&&jobs.length>0&&(numeric/jobs.length)>=0.25;
window.WORKNAIJA_SALARY_READY=ready;
window.WORKNAIJA_SALARY_EVIDENCE={numericNaira:numeric,liveJobs:jobs.length,minimumCount:10,minimumShare:0.25};
function hide(el){if(!el)return;el.hidden=true;el.setAttribute("aria-hidden","true");if("value" in el)el.value=el.id==="salaryFilter"||el.id==="fsSalary"?"0":"";}
function applySalaryRule(){
 if(ready)return;
 hide(document.getElementById("salaryFilter"));
 var sort=document.getElementById("sort");
 if(sort){var opt=sort.querySelector('option[value="salary"]');if(opt)opt.remove();if(sort.value==="salary")sort.value="new";}
 var rm=document.getElementById("rmSalary");if(rm)hide(rm.closest("label")||rm);
 var match=document.querySelector('input[name="salary"]');if(match)hide(match.closest("label")||match);
 document.querySelectorAll('[data-chip="salary"]').forEach(hide);
 var fs=document.getElementById("fsSalary");
 if(fs){hide(fs);var lab=document.querySelector('label[for="fsSalary"]');hide(lab);fs.value="0";}
 if(window.WN_FILTERS)window.WN_FILTERS.salaryStated=false;
}
document.querySelectorAll("[data-footer-category]").forEach(function(link){
 var category=link.getAttribute("data-footer-category");
 if(category)link.href="/category/"+encodeURIComponent(category.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,""));
});
applySalaryRule();
if(window.MutationObserver){
 var observer=new MutationObserver(function(){applySalaryRule()});
 observer.observe(document.body,{childList:true,subtree:true});
 setTimeout(function(){observer.disconnect()},8000);
}
})();
/* Compact branded hamburger menu on every public page. */
(function(){
"use strict";
var btn=document.getElementById("menu"),nav=document.getElementById("mainNav");
if(!btn||!nav)return;
var closeBtn=document.getElementById("menuClose");
if(!nav.querySelector(".menuBrand")){
 var brand=document.createElement("div");brand.className="menuBrand";
 brand.innerHTML='<span class="menuLogo" aria-hidden="true">W</span><span class="menuWordmark">WorkNaija <b>Daily</b></span>';
 if(closeBtn)brand.appendChild(closeBtn);
 nav.insertBefore(brand,nav.firstChild);
}
btn.setAttribute("aria-controls","mainNav");
function markCurrent(){
 var path=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"");
 if(!path)path="index";
 var hash=location.hash;
 nav.querySelectorAll("a").forEach(function(a){
  var href=a.getAttribute("href")||"",page=href.split("#")[0].replace(/\.html$/,""),frag=href.indexOf("#")>=0?"#"+href.split("#")[1]:"";
  if(!page)page="index";
  var current=frag?(page===path&&frag===hash):(page===path);
  if(current)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
 });
}
markCurrent();
window.addEventListener("hashchange",markCurrent);
function isOpen(){return nav.classList.contains("open")}
function setOpen(open,refocus){
 nav.classList.toggle("open",open);
 btn.setAttribute("aria-expanded",String(open));
 btn.setAttribute("aria-label",open?"Close menu":"Open menu");
 btn.textContent="☰";
 if(open&&closeBtn)closeBtn.focus();
 if(!open&&refocus)btn.focus();
}
btn.onclick=function(){setOpen(!isOpen(),false)};
if(closeBtn)closeBtn.onclick=function(){setOpen(false,true)};
nav.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){setTimeout(markCurrent,0);setOpen(false,false)})});
document.addEventListener("click",function(e){if(isOpen()&&!nav.contains(e.target)&&!btn.contains(e.target))setOpen(false,false)});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&isOpen())setOpen(false,true)});
window.addEventListener("resize",function(){if(window.innerWidth>820&&isOpen())setOpen(false,false)});
})();
/* Trust and safety carousel, matching the journey strip. */
(function(){
"use strict";
var trust=document.querySelector("#trust .trustCarouselSource");
if(!trust||trust.closest(".trustCarousel"))return;
var cards=Array.prototype.slice.call(trust.children);
if(!cards.length)return;
var carousel=document.createElement("div");carousel.className="trustCarousel";carousel.tabIndex=0;carousel.setAttribute("aria-label","Trust and safety");
var track=document.createElement("div");track.className="trustTrack";
var group=document.createElement("div");group.className="trustGroup";
cards.forEach(function(card){group.appendChild(card)});
var clone=group.cloneNode(true);clone.setAttribute("aria-hidden","true");
track.appendChild(group);track.appendChild(clone);carousel.appendChild(track);
trust.replaceWith(carousel);
})();
