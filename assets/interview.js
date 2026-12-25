/* WorkNaija Interview Confidence Coach. Transparent rule-based practice
feedback on this device. Not a human interviewer, not an accent judge,
and not presented as AI. */
(function(){'use strict';
var ROLE_BANK={
general:{label:'General / Graduate & NYSC',keywords:['experience','skill','learn','team','result','responsible','project'],questions:[
['Tell me about yourself.','Warm up','Present tense for who you are now, past tense for proof, future tense for why this role. 60 to 90 seconds.','present'],
['Tell me about a time you solved a difficult problem.','Proof story','STAR: Situation, Task, Action, Result. Past tense carries the story.','past'],
['Why do you want this role, and why this company?','Role fit','Name something specific about the employer. No generic praise.','present'],
['What is your greatest strength, with a real example?','Strength','Claim, example, result. One strength proved well beats five listed.','past'],
['How do you handle pressure or a tight deadline?','Working style','One real example, then your method.','past'],
['What salary are you expecting, and when can you start?','Close','Clear range, location plan and notice period. No apology.','future'],
['Do you have any questions for us?','Close','Ask about success in 90 days, the team and next steps.','future']]},
customer:{label:'Customer Service / Support',keywords:['customer','resolve','listen','complaint','satisfaction','ticket','empathy','follow up'],questions:[
['Tell me about yourself and your customer service experience.','Warm up','Who you are, where you served customers, one result.','present'],
['Tell me about an angry customer you calmed down.','Proof story','Past tense. What they said, what you did, how it ended.','past'],
['A customer is shouting and others are watching. What do you do?','Scenario','Listen, acknowledge, move, solve, follow up.','present'],
['How do you handle a problem you cannot solve immediately?','Escalation','Ownership: timeline, escalation, updates, no disappearing.','present'],
['Which tools have you used: CRM, ticketing, phone or chat systems?','Tools','Only tools you truly use. Say what you are learning honestly.','past'],
['Why should we trust you with our customers?','Trust','Proof of patience, accuracy and follow-through.','present'],
['What salary are you expecting, and can you work shifts?','Close','Be clear and honest about shifts and start date.','future']]},
admin:{label:'Admin / Operations / EA',keywords:['organise','schedule','record','document','deadline','coordinate','report','process','follow up'],questions:[
['Tell me about yourself and the operations work you have done.','Warm up','Scope, systems and one measurable result.','present'],
['Tell me about a time you fixed a broken process or messy record.','Proof story','Past tense STAR story with before and after.','past'],
['Your manager gives you five urgent tasks at once. How do you prioritise?','Scenario','Impact, deadline, owner, communication.','present'],
['How do you keep documents and records accurate?','Accuracy','Naming, checks, versions, backup, confidentiality.','present'],
['Which tools do you use: Excel, Google Workspace, email, calendars?','Tools','Real proficiency only, with examples.','past'],
['Tell me about a deadline you nearly missed. What happened?','Honesty','Own it, explain the fix, show the lesson.','past'],
['When can you start, and what salary range works for you?','Close','Clear and calm.','future']]},
sales:{label:'Sales / Business Development',keywords:['customer','target','pipeline','follow up','revenue','lead','close','relationship','product'],questions:[
['Sell yourself to me in one minute.','Warm up','Value, proof, fit. Confident, not boastful.','present'],
['Tell me about a difficult sale you closed, or one you lost.','Proof story','Past tense. Numbers only if they are real.','past'],
['A prospect says your price is too high. What do you say?','Objection','Value before discount. Ask, listen, reframe.','present'],
['How do you find and follow up new leads?','Pipeline','Daily method, records, follow-up rhythm.','present'],
['How do you handle rejection and slow months?','Resilience','Example plus system, not just motivation.','past'],
['What do you know about our product and customers?','Research','Specifics beat generic praise.','present'],
['What salary and commission structure are you expecting?','Close','Base, commission and target clarity.','future']]},
teaching:{label:'Teaching / Education',keywords:['student','lesson','class','curriculum','assess','parent','learning','discipline','subject'],questions:[
['Tell me about yourself as a teacher.','Warm up','Subject, levels taught, philosophy in one line.','present'],
['Tell me about a lesson that worked very well. Why did it work?','Proof story','Past tense: plan, activity, evidence of learning.','past'],
['A class is noisy and not listening. What do you do?','Scenario','Calm routine, positive discipline, no shouting match.','present'],
['How do you support a student who is falling behind?','Inclusion','Diagnose, scaffold, check, involve parents early.','present'],
['How do you assess learning beyond examinations?','Assessment','Questions, tasks, feedback, records.','present'],
['What is your NYSC and licence position, honestly?','Eligibility','State it plainly and say what you are doing about gaps.','present'],
['When can you start, and what salary are you expecting?','Close','Clear range and availability.','future']]},
hr:{label:'HR / People Operations',keywords:['employee','recruit','onboard','policy','confidential','performance','training','record','manager'],questions:[
['Tell me about your HR or people operations experience.','Warm up','Hiring, onboarding, records, reviews, payroll support.','present'],
['Tell me about a difficult employee issue you handled.','Proof story','Past tense, confidentiality protected, fair process.','past'],
['How would you run recruitment for a role you have never hired before?','Scenario','Brief, scorecard, sourcing, structured interviews.','future'],
['How do you keep employee records confidential and accurate?','Trust','Access control, checks, retention, discretion.','present'],
['A manager wants to skip the process for a favourite candidate. What do you do?','Integrity','Respectful pushback with policy and risk.','present'],
['Which HR tools or spreadsheets have you used?','Tools','Honest proficiency with examples.','past'],
['What salary are you expecting, and when can you start?','Close','Clear and professional.','future']]},
tech:{label:'Tech / Data / AI Support',keywords:['build','data','user','test','debug','tool','project','deploy','support','document'],questions:[
['Tell me about yourself and the products or systems you have built or supported.','Warm up','Users, problem, your part, result.','present'],
['Tell me about a hard bug or data problem you solved.','Proof story','Past tense: symptom, investigation, fix, prevention.','past'],
['A user reports a problem you cannot reproduce. What do you do?','Scenario','Questions, logs, environment, workaround, updates.','present'],
['How do you learn a new tool quickly?','Learning','Method plus a recent real example.','present'],
['Explain a technical issue to a non-technical manager.','Communication','Impact first, plain language, options, timeline.','present'],
['What are you building or practising right now?','Growth','Honest current level, no inflated titles.','present'],
['What salary are you expecting, and are you open to remote work?','Close','Range, timezone, availability.','future']]},
health:{label:'Healthcare / NGO / Programme',keywords:['patient','community','safeguarding','record','referral','programme','report','field','consent'],questions:[
['Tell me about yourself and your health or programme experience.','Warm up','Setting, population served, your responsibility.','present'],
['Tell me about a difficult field or patient situation you handled.','Proof story','Past tense, privacy protected, protocol followed.','past'],
['What do you do when you notice a safeguarding concern?','Safeguarding','Safety first, report properly, document.','present'],
['How do you keep accurate records under pressure?','Records','Contemporaneous notes, checks, confidentiality.','present'],
['How do you work with a community that does not trust your programme?','Community','Listen, local leaders, consistency, feedback.','present'],
['What licences or certifications do you hold, honestly?','Eligibility','Exact status, renewal dates, gaps stated plainly.','present'],
['When can you start, and are you willing to travel or relocate?','Close','Honest availability and location plan.','future']]}
};
var FILLERS=['um','uh','erm','like','you know','actually','basically','literally','kind of','sort of','i mean'];
var PAST=['was','were','had','did','went','came','saw','took','gave','made','found','told','became','brought','thought','felt','kept','held','wrote','spoke','chose','built','sent','paid','met','ran','began','grew','led','won','lost','taught','caught','bought','sold','spent','left','got','knew','heard','understood','managed'];
var PRESENT=['am','is','are','have','has','do','does','work','handle','use','help','support','manage','keep','follow','check','ensure','believe','know'];
var FUTURE=['will','going to','plan to','hope to','would like to','next','future','start'];
var STAR=['situation','task','action','result','because','so i','then i','after that','as a result','improved','reduced','increased','resolved','completed','delivered'];
var RULES=[
[/\bI (is|are|has|does|were)\b/gi,'Subject and verb do not match after “I”.','I am / I have / I do / I was'],
[/\b(he|she|it) (are|were|have|do|don't)\b/gi,'Third person singular needs its matching verb.','he/she/it is, was, has, does, doesn’t'],
[/\b(they|we|you) was\b/gi,'Plural subject with “was”.','they/we/you were'],
[/\bdid (went|came|saw|took|gave|made|did|ran|spoke|wrote|chose)\b/gi,'After “did”, use the base verb.','did go / did come / did see'],
[/\bto (went|came|saw|took|gave|made|ran|spoke|wrote)\b/gi,'After “to”, use the base verb.','to go / to come / to see'],
[/\bwill (went|came|saw|took|gave|made|ran|spoke|wrote|is|are)\b/gi,'After “will”, use the base verb.','will go / will be'],
[/\b(am|is|are) (go|come|work|handle|manage|do|make)\b/gi,'Continuous tense needs -ing, or drop am/is/are.','I am going / I go'],
[/\bmore (better|easier|faster|stronger|higher|lower)\b/gi,'Double comparative.','better / easier / faster'],
[/\bmost (easiest|best|fastest|strongest)\b/gi,'Double superlative.','easiest / best / fastest'],
[/\ba (hour|honest|heir)\b/gi,'Use “an” before a vowel sound.','an hour / an honest answer'],
[/\ban (university|user|one|european)\b/gi,'Use “a” before a “yoo/wun” sound.','a university / a user'],
[/\bme and (my|the|a)\b/gi,'Start with the other person and use “I”.','My manager and I'],
[/\bI am having (experience|knowledge|skills?)\b/gi,'Experience is usually simple present.','I have experience'],
[/\byesterday I (go|come|work|handle|manage|do|make|see|take)\b/gi,'“Yesterday” needs past tense.','Yesterday I went / worked / handled'],
[/\blast (year|month|week) I (go|come|work|handle|manage|do|make|see|take)\b/gi,'Finished past period needs past tense.','Last year I worked / handled'],
[/\bdoesn't (has|does|goes|works|handles)\b/gi,'After “doesn’t”, use the base verb.','doesn’t have / doesn’t go'],
[/\b(\w+) \1\b/gi,'Repeated word.','Say the word once']];
function wordsOf(t){return String(t||'').toLowerCase().match(/[a-z']+/g)||[];}
function countPhrase(t,p){var m=String(t||'').toLowerCase().match(new RegExp('\\b'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','g'));return m?m.length:0;}
function clamp(n){return Math.max(0,Math.min(100,Math.round(n)));}
function analyseAnswer(text,opts){opts=opts||{};var raw=String(text||'').trim(),lower=raw.toLowerCase(),words=wordsOf(raw),wc=words.length;
var sentences=raw.split(/[.!?]+/).map(function(s){return s.trim();}).filter(Boolean);
var sc=Math.max(sentences.length,wc?1:0),avg=sc?wc/sc:0,seconds=Number(opts.seconds||0);
var wpm=seconds>=8&&wc?Math.round(wc/(seconds/60)):0;
var fillers=0,detail=[];FILLERS.forEach(function(f){var c=countPhrase(lower,f);if(c){fillers+=c;detail.push(f+' ×'+c);}});
var like=countPhrase(lower,'like');if(like&&like<3){fillers-=like;detail=detail.filter(function(d){return d.indexOf('like')!==0;});}
var issues=[];RULES.forEach(function(r){var m,re=new RegExp(r[0].source,'gi'),seen=0;while((m=re.exec(raw))!==null&&seen<2){if(r[1]==='Repeated word.'&&/^(ha|very|really|so)$/i.test(m[1]))continue;issues.push({snippet:m[0],note:r[1],fix:r[2]});seen++;}});
var past=PAST.reduce(function(a,w){return a+countPhrase(lower,w);},0)+(lower.match(/\b[a-z]{3,}ed\b/g)||[]).length;
var present=PRESENT.reduce(function(a,w){return a+countPhrase(lower,w);},0);
var future=FUTURE.reduce(function(a,w){return a+countPhrase(lower,w);},0);
var tt=Math.max(past+present+future,1);
var tense={past:past,present:present,future:future,pastPct:Math.round(past/tt*100),presentPct:Math.round(present/tt*100),futurePct:Math.round(future/tt*100)};
var star=STAR.reduce(function(a,w){return a+countPhrase(lower,w);},0);
var numbers=(raw.match(/\b\d[\d,.]*\s*(%|percent|people|customers|clients|days|weeks|months|years)?/gi)||[]).length;
var keywords=(opts.keywords||[]).filter(function(k){return lower.indexOf(k)!==-1;});
var completion=wc===0?0:clamp(wc/1.1);if(wc>0&&wc<35)completion=Math.min(completion,38);if(wc>260)completion=Math.max(55,completion-Math.round((wc-260)/12));
var grammar=wc===0?0:clamp(100-issues.length*14-(avg>34?12:0)-(avg>0&&avg<5&&wc>40?10:0));
var structure=wc===0?0:clamp(28+Math.min(star,6)*10+(sc>=4?14:sc*3)+(avg>=9&&avg<=24?10:0));
var relevance=wc===0?0:clamp(30+keywords.length*11+Math.min(numbers,3)*9+Math.min(star,4)*5);
var delivery=wc===0?0:clamp(100-Math.max(0,fillers-2)*9-(wpm&&(wpm<75||wpm>185)?18:0)-(wpm&&(wpm<95||wpm>165)?8:0));
var confidence=clamp(completion*.24+grammar*.22+structure*.20+relevance*.22+delivery*.12);
var strengths=[],fixes=[];
if(wc>=70&&wc<=220)strengths.push('Good answer length: enough detail without rambling.');
if(star>=3)strengths.push('Clear story structure. The interviewer can follow what happened and what changed.');
if(numbers>=1)strengths.push('You used a concrete number or timeframe. Specific proof sounds confident.');
if(keywords.length>=3)strengths.push('Role language is present: '+keywords.slice(0,5).join(', ')+'.');
if(issues.length===0&&wc>=40)strengths.push('No common grammar or tense errors detected in this answer.');
if(fillers<=2&&wc>=40)strengths.push('Clean delivery with very few filler words.');
if(wpm>=105&&wpm<=160)strengths.push('Speaking pace looks comfortable at about '+wpm+' words per minute.');
if(wc>0&&wc<45)fixes.push('Too short to convince. Add one real example: what happened, what you did, and the result.');
if(wc>260)fixes.push('Too long. Cut to the strongest example and finish with the result.');
if(avg>34)fixes.push('Some sentences are very long. Break them into shorter sentences so you can breathe and stay in control.');
if(fillers>4)fixes.push('Filler words are weakening delivery ('+detail.join(', ')+'). Pause silently instead. A pause sounds confident.');
if(wpm>175)fixes.push('You are speaking fast, about '+wpm+' words per minute. Slow down slightly and land the result clearly.');
if(wpm&&wpm<85&&wc>=40)fixes.push('Pace is slow, about '+wpm+' words per minute. Keep sentences moving; confidence sounds steady, not rushed.');
if(numbers===0&&wc>=60)fixes.push('Add one honest number if you have it: people helped, time saved, records handled, or timeframe.');
if(keywords.length<2&&wc>=50)fixes.push('Connect the answer to this role more directly. Use the language of the job advert, honestly.');
var exp=opts.expectedTense||'present',note='';
if(exp==='past'&&wc>=45&&tense.pastPct<25)note='This question asks for a past story, but past tense is light ('+tense.pastPct+'% of tense markers). Tell it as finished action: “I handled… I resolved… the result was…”';
else if(exp==='past'&&tense.pastPct>=35)note='Tense fit is good: the story is told mainly in past tense ('+tense.pastPct+'%), as a completed example should be.';
else if(exp==='future'&&wc>=35&&future===0)note='This is a future or closing question. Add a clear future line: “I will…”, “I can start…”, “I would ask…”';
else if(exp==='present'&&wc>=45&&tense.presentPct<20)note='This question is about how you work now. Anchor it in present tense: “I handle… I check… I follow up…”';
else if(wc>=45)note='Tense mix: past '+tense.pastPct+'%, present '+tense.presentPct+'%, future '+tense.futurePct+'%. That balance suits this question.';
return{words:wc,sentences:sc,avgSentence:Math.round(avg*10)/10,seconds:seconds,wpm:wpm,fillers:fillers,fillerDetail:detail,issues:issues.slice(0,6),tense:tense,tenseNote:note,star:star,numbers:numbers,keywords:keywords,scores:{confidence:confidence,completion:completion,grammar:grammar,structure:structure,relevance:relevance,delivery:delivery},strengths:strengths.slice(0,4),fixes:fixes.slice(0,4)};}
if(typeof module!=='undefined'&&module.exports)module.exports={analyseAnswer:analyseAnswer,ROLE_BANK:ROLE_BANK};
if(typeof document==='undefined')return;
var $=function(id){return document.getElementById(id);};
var roleKey=localStorage.getItem('wn-iv-role')||'general';if(!ROLE_BANK[roleKey])roleKey='general';
var level=localStorage.getItem('wn-iv-level')||'experienced';
var customRole=localStorage.getItem('wn-iv-custom-role')||'';
var cur=0,store={},results={};
try{store=JSON.parse(localStorage.getItem('wn-iv-coach')||'{}');}catch(e){}
try{results=JSON.parse(localStorage.getItem('wn-iv-results')||'{}');}catch(e){}
function questions(){var base=ROLE_BANK[roleKey].questions.map(function(q){return{q:q[0],tag:q[1],hint:q[2],tense:q[3]};});
if(customRole)base[2]={q:'Why do you want the '+customRole+' role, and why this company?',tag:'Role fit',hint:'Name something specific about the employer and connect your proof to '+customRole+'.',tense:'present'};
if(level==='graduate')base.push({q:'You are early in your career. Why should we choose you, and what is your NYSC position?',tag:'Graduate honesty',hint:'Energy, evidence from school/projects, exact NYSC status. No apology, no invention.',tense:'present'});
if(level==='senior')base.push({q:'How would you improve this function in your first 90 days?',tag:'Senior plan',hint:'Listen first, quick wins, measurable plan, risks.',tense:'future'});
return base;}
function key(){return roleKey+':'+level+':'+cur;}
function save(){store[key()]=$('answer').value;localStorage.setItem('wn-iv-coach',JSON.stringify(store));localStorage.setItem('wn-iv-role',roleKey);localStorage.setItem('wn-iv-level',level);localStorage.setItem('wn-iv-custom-role',customRole);}
var targetSecs=90,remain=90,elapsed=0,tick=null,running=false;
function drawTimer(){$('timer').textContent=String(Math.floor(remain/60)).padStart(2,'0')+':'+String(remain%60).padStart(2,'0');$('timer').classList.toggle('warn',remain<=15&&remain>0);$('timer').classList.toggle('done',remain===0);$('elapsed').textContent=elapsed?elapsed+'s used':'Timer ready';}
function stopTimer(){running=false;clearInterval(tick);tick=null;$('timerBtn').textContent=remain===0?'Restart timer':'Start timer';drawTimer();}
function resetTimer(){stopTimer();remain=targetSecs;elapsed=0;drawTimer();}
function startTimer(){if(running){stopTimer();return;}if(remain===0){remain=targetSecs;elapsed=0;}running=true;$('timerBtn').textContent='Pause timer';drawTimer();tick=setInterval(function(){if(remain>0){remain--;elapsed++;drawTimer();}if(remain===0){stopTimer();stopListening();$('ivMsg').textContent='Time. Finish your last sentence, then tap Get feedback.';}},1000);}
function renderList(){var qs=questions();$('qList').innerHTML=qs.map(function(x,i){var t=store[roleKey+':'+level+':'+i]||'',done=t.trim().length>20,scored=results[roleKey+':'+level+':'+i];return '<button type="button" class="qItem '+(i===cur?'active':'')+' '+(done?'done':'')+'" data-i="'+i+'"><span class="qNum">'+(done?'✓':i+1)+'</span><span><b>'+x.q+'</b><small>'+x.tag+(scored?' · confidence '+scored+'/100':'')+'</small></span></button>';}).join('');
Array.prototype.forEach.call(document.querySelectorAll('.qItem'),function(b){b.onclick=function(){save();stopListening();cur=+b.dataset.i;render();};});}
function updateCount(){var wc=wordsOf($('answer').value).length;$('wordCount').textContent=wc+' words'+(wc&&wc<45?' · add a real example':wc>260?' · trim it down':wc>=70?' · good length':'');}
function render(){var qs=questions(),x=qs[cur];$('roleSelect').value=roleKey;$('levelSelect').value=level;$('customRole').value=customRole;
$('qMeta').textContent='Question '+(cur+1)+' of '+qs.length+' • '+x.tag+' • '+ROLE_BANK[roleKey].label;
$('qText').textContent=x.q;$('qHint').textContent='Coach hint: '+x.hint;$('answer').value=store[key()]||'';
updateCount();renderList();resetTimer();
$('feedback').innerHTML='<b>Your feedback will appear here</b><p>Answer by voice or text, then tap <b>Get feedback</b>. You will see a confidence score, English and tense checks, filler words, pace and exactly what to fix. Transparent rule-based practice feedback on this device, not a human judgement and never an accent score.</p>';}
function bar(label,v){return '<div class="scoreRow"><span>'+label+'</span><div class="scoreTrack"><i style="width:'+v+'%"></i></div><b>'+v+'</b></div>';}
function showFeedback(){save();var x=questions()[cur];var a=analyseAnswer($('answer').value,{seconds:elapsed,keywords:ROLE_BANK[roleKey].keywords,expectedTense:x.tense});
if(a.words<8){$('ivMsg').textContent='Give a fuller answer first, by voice or text, then get feedback.';return;}
results[key()]=a.scores.confidence;localStorage.setItem('wn-iv-results',JSON.stringify(results));
var band=a.scores.confidence>=80?'Interview ready tone':a.scores.confidence>=65?'Strong, with polish needed':a.scores.confidence>=45?'Building confidence':'Needs practice';
var html='<div class="confHead"><div class="confRing" style="--p:'+a.scores.confidence+'"><span>'+a.scores.confidence+'</span><small>/100</small></div><div><b>Confidence score</b><p>'+band+'</p><small>'+a.words+' words · '+a.sentences+' sentences'+(a.wpm?' · about '+a.wpm+' wpm':'')+' · '+a.fillers+' filler words</small></div></div>';
html+=bar('Answer completeness',a.scores.completion)+bar('English & grammar',a.scores.grammar)+bar('Structure',a.scores.structure)+bar('Role relevance & proof',a.scores.relevance)+bar('Delivery & pace',a.scores.delivery);
html+='<h4>Tense check</h4><p>'+a.tenseNote+'</p><div class="tenseRow"><span>Past <b>'+a.tense.pastPct+'%</b></span><span>Present <b>'+a.tense.presentPct+'%</b></span><span>Future <b>'+a.tense.futurePct+'%</b></span></div>';
if(a.strengths.length)html+='<h4>What sounded confident</h4><ul>'+a.strengths.map(function(s){return '<li>'+s+'</li>';}).join('')+'</ul>';
if(a.issues.length)html+='<h4>English fixes</h4><ul>'+a.issues.map(function(i){return '<li>“'+i.snippet+'” — '+i.note+' Say: <b>'+i.fix+'</b>.</li>';}).join('')+'</ul>';
if(a.fixes.length)html+='<h4>Do this next attempt</h4><ul>'+a.fixes.map(function(s){return '<li>'+s+'</li>';}).join('')+'</ul>';
html+='<p class="coachFine">Rule-based practice feedback from your transcript: length, structure, role proof, common grammar and tense patterns, fillers and pace. It does not judge your accent or decide hiring.</p>';
$('feedback').innerHTML=html;$('ivMsg').textContent='Feedback ready. Improve one thing, answer again, and watch the score move.';renderList();}
function showSummary(){save();var qs=questions(),scored=[],answered=0;
qs.forEach(function(x,i){var t=store[roleKey+':'+level+':'+i]||'';if(t.trim().length>20)answered++;var a=analyseAnswer(t,{keywords:ROLE_BANK[roleKey].keywords,expectedTense:x.tense});if(a.words>=8)scored.push({q:x.q,a:a});});
if(!scored.length){$('ivMsg').textContent='Answer at least one question, then open the session summary.';return;}
var avg=Math.round(scored.reduce(function(s,r){return s+r.a.scores.confidence;},0)/scored.length);
var labels={completion:'answer completeness',grammar:'English and grammar',structure:'structure',relevance:'role relevance and proof',delivery:'delivery and pace'};
var weakest=Object.keys(labels).map(function(k){return{k:k,v:Math.round(scored.reduce(function(s,r){return s+r.a.scores[k];},0)/scored.length)};}).sort(function(a,b){return a.v-b.v;})[0];
var best=scored.slice().sort(function(a,b){return b.a.scores.confidence-a.a.scores.confidence;})[0];
$('feedback').innerHTML='<div class="confHead"><div class="confRing" style="--p:'+avg+'"><span>'+avg+'</span><small>/100</small></div><div><b>Session confidence</b><p>'+answered+' of '+qs.length+' questions answered with detail</p></div></div><h4>Strongest answer</h4><p>“'+best.q+'” scored '+best.a.scores.confidence+'/100. Keep that structure.</p><h4>Focus next</h4><p>Your weakest area is <b>'+labels[weakest.k]+'</b> at '+weakest.v+'/100. Practise two more answers fixing only that, then retest.</p><h4>Confidence routine</h4><ul><li>Answer out loud once without stopping.</li><li>Read the feedback and choose one fix.</li><li>Answer again inside the timer.</li><li>Finish with the result and why it fits the role.</li></ul><p class="coachFine">Scores are practice signals from transparent rules, not a hiring decision.</p>';}
var Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,recog=null,listening=false,baseText='';
function setVoiceStatus(m){$('voiceNote').textContent=m;}
function stopListening(){if(recog&&listening){try{recog.stop();}catch(e){}}listening=false;document.body.classList.remove('listening');if($('micBtn')){$('micBtn').textContent='🎙 Start speaking';$('micBtn').classList.remove('live');}}
function startListening(){if(!Recognition){setVoiceStatus('Voice typing is not supported in this browser. No problem: type your answer, or open this page in Chrome or Edge for voice. Feedback works the same from text.');$('answer').focus();return;}
baseText=$('answer').value.trim();recog=new Recognition();recog.lang='en-NG';recog.interimResults=true;recog.continuous=true;recog.maxAlternatives=1;
recog.onresult=function(e){var fin='',interim='';for(var i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)fin+=e.results[i][0].transcript+' ';else interim+=e.results[i][0].transcript;}if(fin)baseText=(baseText+' '+fin).trim();$('answer').value=(baseText+(interim?' '+interim:'')).trim();updateCount();};
recog.onerror=function(e){stopListening();if(e.error==='not-allowed'||e.error==='service-not-allowed')setVoiceStatus('Microphone permission was blocked. Allow the microphone in your browser, or type your answer. Camera is never used.');else if(e.error==='no-speech')setVoiceStatus('I did not hear speech. Move closer to the microphone and try again, or type your answer.');else setVoiceStatus('Voice typing stopped ('+e.error+'). Your text is safe. Type, or tap Start speaking again.');};
recog.onend=function(){if(listening)stopListening();save();};
try{recog.start();listening=true;document.body.classList.add('listening');$('micBtn').textContent='⏹ Stop speaking';$('micBtn').classList.add('live');setVoiceStatus('Listening. Speak naturally, no face on camera. Tap Stop speaking when you finish. Speech recognition is provided by your browser and may use its speech service; WorkNaija stores only the transcript on this device.');if(!running)startTimer();}catch(err){setVoiceStatus('Voice typing could not start. Type your answer instead. Feedback still works.');}}
function speakQuestion(){if(!('speechSynthesis' in window)){$('ivMsg').textContent='Question audio is not supported in this browser. Read the question aloud yourself, then answer.';return;}window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(questions()[cur].q);u.lang='en-NG';u.rate=.96;window.speechSynthesis.speak(u);$('ivMsg').textContent='Interviewer question playing. Answer when it finishes.';}
$('roleSelect').onchange=function(){save();roleKey=this.value;cur=0;stopListening();render();};
$('levelSelect').onchange=function(){save();level=this.value;cur=0;render();};
$('customRole').oninput=function(){customRole=this.value.trim();save();renderList();$('qHint').textContent='Coach hint: '+questions()[cur].hint;if(cur===2)$('qText').textContent=questions()[cur].q;};
$('durationSelect').onchange=function(){targetSecs=+this.value;resetTimer();};
$('timerBtn').onclick=startTimer;$('timerReset').onclick=resetTimer;
$('micBtn').onclick=function(){listening?stopListening():startListening();};
$('hearBtn').onclick=speakQuestion;
$('feedbackBtn').onclick=function(){stopListening();stopTimer();showFeedback();};
$('makeSummary').onclick=showSummary;
$('nextQ').onclick=function(){save();stopListening();if(cur<questions().length-1){cur++;render();}else showSummary();};
$('prevQ').onclick=function(){save();stopListening();if(cur>0){cur--;render();}};
$('answer').oninput=function(){updateCount();save();};
$('sampleBtn').onclick=function(){$('answer').value='I am a customer service professional and I have worked with customers in a bank. Last year, a customer came in angry because a transfer had failed twice. I listened first, I checked the record, and I called the operations team while the customer waited. We found the error and we reversed the charge the same day. The customer thanked me and later opened another account with us. I learned that calm listening and clear updates build trust, and I will bring that same care to this role.';elapsed=42;updateCount();save();showFeedback();};
$('clearBtn').onclick=function(){if(!window.confirm('Clear saved answers and scores for this role on this device?'))return;Object.keys(store).forEach(function(k){if(k.indexOf(roleKey+':'+level+':')===0)delete store[k];});Object.keys(results).forEach(function(k){if(k.indexOf(roleKey+':'+level+':')===0)delete results[k];});localStorage.setItem('wn-iv-coach',JSON.stringify(store));localStorage.setItem('wn-iv-results',JSON.stringify(results));cur=0;render();};
$('notes').value=localStorage.getItem('wn-iv-notes')||'';$('notes').oninput=function(e){localStorage.setItem('wn-iv-notes',e.target.value);};
$('ivForm').onsubmit=function(e){e.preventDefault();$('ivFormMsg').textContent='Preview only: nothing was submitted. On approval this request enters the admin queue like CV Studio.';};
if(!Recognition)setVoiceStatus('Voice typing is not supported in this browser. Type your answer here, or open this page in Chrome or Edge for voice. Feedback works the same from text.');
render();
})();
