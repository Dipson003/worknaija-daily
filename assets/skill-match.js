/* Skill wording match for Job Match. Exact words and named related terms only.
   A related term is reported as related wording, not proof of the same skill. */
(function (root) {
  'use strict';
  var FAMILIES = [
    ['customer service','customer support','customer success','client support','help desk','call centre','call center'],
    ['data analysis','data analytics','excel','power bi','sql','reporting'],
    ['social media','content creation','community management','digital marketing'],
    ['human resources','hr','recruitment','people operations','talent acquisition'],
    ['administration','admin','office management','executive assistant','operations support'],
    ['sales','business development','account management','client acquisition'],
    ['teaching','tutoring','training','facilitation','education'],
    ['logistics','procurement','supply chain','inventory','warehouse'],
    ['accounting','finance','bookkeeping','audit','payroll'],
    ['software development','programming','web development','javascript','python'],
    ['nursing','patient care','clinical care','healthcare'],
    ['programme management','program management','project management','monitoring and evaluation','m&e']
  ];
  function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9&+ ]+/g,' ').replace(/\s+/g,' ').trim();}
  function contains(text, phrase){
    var t=' '+norm(text)+' ', p=norm(phrase);
    return p.length>1 && t.indexOf(' '+p+' ')!==-1 || t.indexOf(' '+p+'s ')!==-1;
  }
  function matchSkills(skills, advertText){
    var exact=[], related=[];
    (skills||[]).forEach(function(skill){
      var s=norm(skill); if(!s)return;
      if(contains(advertText,s)){exact.push(skill);return;}
      for(var i=0;i<FAMILIES.length;i++){
        var fam=FAMILIES[i];
        if(fam.indexOf(s)===-1)continue;
        var hit=fam.filter(function(term){return term!==s&&contains(advertText,term);})[0];
        if(hit){related.push({skill:skill,advertTerm:hit});break;}
      }
    });
    return {exact:exact,related:related};
  }
  root.WN_SKILL_MATCH={matchSkills:matchSkills,families:FAMILIES};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.WN_SKILL_MATCH;
})(typeof window!=='undefined'?window:globalThis);
