/* Editorial pass helpers: salary controls appear only when stated-pay data can support them. */
(function(){
"use strict";
var jobs=window.WORKNAIJA_JOBS||[];
var numeric=jobs.filter(function(j){return Number(j.salary)>0}).length;
var ready=numeric>=10&&jobs.length>0&&(numeric/jobs.length)>=0.25;
window.WORKNAIJA_SALARY_READY=ready;
window.WORKNAIJA_SALARY_EVIDENCE={numericNaira:numeric,liveJobs:jobs.length,minimumCount:10,minimumShare:0.25};
function hide(el){if(!el)return;el.hidden=true;el.setAttribute("aria-hidden","true");if("value" in el)el.value=el.id==="salaryFilter"||el.id==="fsSalary"?"0":"";}
function note(anchor){
 if(ready||!anchor||document.querySelector(".salaryUnavailable"))return;
 var p=document.createElement("p");p.className="salaryUnavailable";
 p.innerHTML="<b>Salary filter hidden for now.</b> "+numeric+" of "+jobs.length+" current listings state a numeric naira salary. It returns when at least 10 listings and 25% of live jobs state pay.";
 anchor.insertAdjacentElement("afterend",p);
}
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
 note(document.querySelector(".filters")||document.querySelector(".rmFilters")||document.getElementById("rmMatchForm"));
}
document.querySelectorAll("[data-footer-category]").forEach(function(link){
 var category=link.getAttribute("data-footer-category");
 if(category)link.href="index.html?category="+encodeURIComponent(category)+"#jobs";
});
applySalaryRule();
if(window.MutationObserver){
 var observer=new MutationObserver(function(){applySalaryRule()});
 observer.observe(document.body,{childList:true,subtree:true});
 setTimeout(function(){observer.disconnect()},8000);
}
})();
