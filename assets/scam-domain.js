/* Domain comparison for the Scam Checker. A match only means the route uses
   the domain supplied or recorded. It does not prove an employer is genuine. */
(function(root){
'use strict';
var FREE=['gmail.com','yahoo.com','hotmail.com','outlook.com','live.com','icloud.com','aol.com','proton.me','protonmail.com'];
var SHORT=['bit.ly','tinyurl.com','t.co','wa.link','t.me','telegram.me','whatsapp.com','chat.whatsapp.com','forms.gle','goo.gl','rb.gy','cutt.ly'];
function hostOf(raw){
  var s=String(raw||'').trim().toLowerCase(); if(!s)return '';
  var email=s.match(/[a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,})/); if(email)return email[1].replace(/^www\./,'');
  if(!/^[a-z][a-z0-9+.-]*:\/\//.test(s))s='https://'+s;
  try{return new URL(s).hostname.replace(/^www\./,'');}catch(e){return '';}
}
function isSubdomain(host,parent){return host===parent||host.endsWith('.'+parent);}
function compareRoute(raw,expectedRaw,knownHosts){
  var host=hostOf(raw), expected=hostOf(expectedRaw), notes=[], level='unknown';
  if(!host){return {host:'',expected:expected,level:'invalid',notes:['Paste a full application link or recruiter email address.']};}
  if(FREE.indexOf(host)!==-1){level='caution';notes.push('Free email domain ('+host+'). Ask for an address on the employer domain.');}
  if(SHORT.some(function(d){return isSubdomain(host,d);})){level='caution';notes.push('Shortened or chat link ('+host+'). It hides the final application route.');}
  if(expected){
    if(isSubdomain(host,expected)){level=level==='caution'?level:'match';notes.push('Domain matches the employer domain supplied: '+host+' is '+expected+' or a subdomain of it.');}
    else if(isSubdomain(expected,host)){level='caution';notes.push('The route uses '+host+', a parent domain of '+expected+'. Check that the employer names this applicant system.');}
    else{
      var label=expected.split('.')[0].replace(/[^a-z0-9]/g,'');
      var hostLabel=host.replace(/[^a-z0-9]/g,'');
      if(label.length>=4&&hostLabel.indexOf(label)!==-1){level='high';notes.push('Possible lookalike domain: '+host+' contains “'+label+'” but does not match '+expected+'.');}
      else{level='caution';notes.push('Domain does not match the employer domain supplied. Route: '+host+'. Expected: '+expected+'.');}
    }
  }else if(Array.isArray(knownHosts)&&knownHosts.indexOf(host)!==-1){
    level=level==='caution'?level:'known';notes.push(host+' appears as a source domain on a current WorkNaija listing. Confirm it belongs to the employer named in your message.');
  }else if(level==='unknown'){
    notes.push('No employer domain was supplied, so no match can be checked. Add the domain from the employer website you found yourself.');
  }
  notes.push('A domain match does not prove the vacancy is genuine. Confirm the same title, location and deadline on the employer careers page.');
  return {host:host,expected:expected,level:level,notes:notes};
}
root.WN_SCAM_DOMAIN={hostOf:hostOf,compareRoute:compareRoute};
if(typeof module!=='undefined'&&module.exports)module.exports=root.WN_SCAM_DOMAIN;
})(typeof window!=='undefined'?window:globalThis);
