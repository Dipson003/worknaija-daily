/* WorkNaija all-pages compact: fold secondary detail, keep the task open.
   Nothing entered is sent or stored. IDs and form controls are preserved. */
(function(){
"use strict";
function fold(el,title,open){
  if(!el||el.closest(".acFold"))return null;
  var d=document.createElement("details");d.className="acFold";if(open)d.open=true;
  try{d.style.order=getComputedStyle(el).order}catch(e){}
  var s=document.createElement("summary");s.textContent=title;
  var b=document.createElement("div");b.className="acFoldBody";
  el.parentNode.insertBefore(d,el);b.appendChild(el);d.appendChild(s);d.appendChild(b);
  return d;
}
function headingText(el,fallback){
  var h=el&&el.querySelector("h1,h2,h3");
  return h?h.textContent.replace(/\s+/g," ").trim():fallback;
}
var page=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"")||"index";
if(page==="jobs")page="find-jobs"; /* /jobs is the Find Jobs page */
function q(s,r){return (r||document).querySelector(s)}
function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

if(page==="index"){
  /* Hero, jobs, categories, stats, paths, tools, trust stay open.
     Long explanatory sections fold like the footer. */
  fold(q("#how"),"How we check job vacancies");
  fold(q("#career-tips"),"Advice for preparing stronger job applications");
  fold(q("#legal"),"Terms, privacy and refunds");
}
if(page==="find-jobs"){
  var filters=q(".rmFilters");
  if(filters){
    var labels=qa(":scope > label",filters);
    if(labels.length>4){
      var d=document.createElement("details");d.className="acFold";
      var s=document.createElement("summary");s.textContent="More filters";
      var b=document.createElement("div");b.className="acFoldBody rmFilters";
      b.style.border="0";b.style.boxShadow="none";b.style.padding="4px 0 8px";
      labels.slice(4).forEach(function(l){b.appendChild(l)});
      d.appendChild(s);d.appendChild(b);filters.appendChild(d);
    }
  }
}
if(page==="salary-intelligence"){
  var table=q(".intelTableWrap");
  fold(table,"See the stated-pay table");
  qa("main .section.roadmap").slice(1).forEach(function(sec){
    fold(sec,headingText(sec,"More salary detail"));
  });
}
if(page==="scam-checker"){
  /* Checklist, paste-check and Report it stay open; the four steps fold. */
  qa("main .section.roadmap").forEach(function(sec){
    if(/four steps/i.test(sec.textContent))fold(sec,"Verify it yourself in four steps");
  });
}
if(page==="privacy"){
  var prose=q(".privacyProse");
  if(prose){
    var heads=qa(":scope > h2",prose);
    heads.forEach(function(h,i){
      var nodes=[h],n=h.nextSibling;
      while(n&&!(n.nodeType===1&&n.tagName==="H2")){var next=n.nextSibling;nodes.push(n);n=next}
      var d=document.createElement("details");d.className="acFold";if(i===0)d.open=true;
      var s=document.createElement("summary");s.textContent=h.textContent.trim();
      var b=document.createElement("div");b.className="acFoldBody";
      h.parentNode.insertBefore(d,h);
      nodes.forEach(function(node){if(node!==h)b.appendChild(node)});
      h.remove();d.appendChild(s);d.appendChild(b);
    });
  }
}
if(page==="cv-studio"){
  /* Packages stay open on desktop, fold on phone/tablet so the
     request form is not followed by a long price list. */
  var pkg=q("main .cvPageAside .cvAsideBlock");
  if(pkg)fold(pkg,headingText(pkg,"Packages"),window.innerWidth>760);
}
if(page==="cv-studio"||page==="post-job"){
  /* Form stays open. Aside guidance and package panels fold. */
  qa("main aside .panel, main aside.panel").forEach(function(p){
    fold(p,headingText(p,"Guidance"));
  });
  qa("main section.panel").forEach(function(p){
    fold(p,headingText(p,"Packages"));
  });
}
if(page==="graduate-nysc"||page==="verification"||page==="job-match"||page==="employers"||page==="alerts"){
  qa("main .rmNote").forEach(function(note){
    fold(note,"Good to know");
  });
}
if(page==="job"){
  /* Job detail renders dynamically: fold safety/Muse side cards when present,
     keep apply card, facts, description and eligibility open. */
  var done=false;
  function foldSide(){
    if(done)return;
    var safety=q(".safetyCard"),muse=q(".museCard");
    if(safety)fold(safety,"Stay safe on this application");
    if(muse)fold(muse,"Tailor with Muse");
    if(safety||muse)done=true;
  }
  foldSide();
  if(window.MutationObserver){
    var mo=new MutationObserver(function(){foldSide();if(done)mo.disconnect()});
    mo.observe(document.body,{childList:true,subtree:true});
    setTimeout(function(){mo.disconnect()},8000);
  }
}
/* Anchor links to folded sections open their fold. */
function openHash(){
  if(!location.hash)return;
  var t=document.getElementById(location.hash.slice(1));
  if(!t)return;
  var d=t.closest(".acFold");
  if(d)d.open=true;
  if(t.classList&&t.classList.contains("acFold"))t.open=true;
}
window.addEventListener("hashchange",openHash);openHash();
})();
