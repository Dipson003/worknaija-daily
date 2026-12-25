const QUESTIONS=[
{q:"Tell me about yourself.",tag:"Warm up",hint:"Keep it under 90 seconds: who you are, your strongest proof, why this role."},
{q:"Tell me about a time you solved a difficult customer or operations problem.",tag:"Proof story",hint:"Use STAR: Situation, Task, Action, Result. Real numbers only."},
{q:"Why do you want this role, and why this company?",tag:"Role fit",hint:"Name something specific about the employer. No generic praise."},
{q:"What tools and systems have you used that match this job?",tag:"Skills",hint:"Only tools you truly use. Say what you are learning, honestly."},
{q:"What salary are you expecting, and when can you start?",tag:"Close",hint:"Give a clear range, your location plan and notice period. No apology."},
{q:"Do you have any questions for us?",tag:"Close",hint:"Ask about success in 90 days, team structure and next steps."}];
let cur=0;const answers=JSON.parse(localStorage.getItem('wn-iv-answers')||'{}');
const $=id=>document.getElementById(id);
function renderList(){$('qList').innerHTML=QUESTIONS.map((x,i)=>`<button type="button" class="qItem ${i===cur?'active':''} ${answers[i]?'done':''}" data-i="${i}"><span class="qNum">${answers[i]?'✓':i+1}</span><span><b>${x.q}</b><small>${x.tag}</small></span></button>`).join('');
document.querySelectorAll('.qItem').forEach(b=>b.onclick=()=>{save();cur=+b.dataset.i;render()});}
function render(){const x=QUESTIONS[cur];$('qMeta').textContent=`Question ${cur+1} of ${QUESTIONS.length} • ${x.tag}`;$('qText').textContent=x.q;$('qHint').textContent='Muse hint: '+x.hint;$('answer').value=answers[cur]||'';renderList();resetTimer()}
function save(){answers[cur]=$('answer').value.trim();localStorage.setItem('wn-iv-answers',JSON.stringify(answers))}
let secs=120,tick;function resetTimer(){clearInterval(tick);secs=120;draw();tick=setInterval(()=>{if(secs>0){secs--;draw()}},1000)}
function draw(){$('timer').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')}
$('nextQ').onclick=()=>{save();if(cur<QUESTIONS.length-1){cur++;render()}else{$('ivMsg').textContent='All questions answered. Tap AI summary.';renderList()}};
$('prevQ').onclick=()=>{save();if(cur>0){cur--;render()}};
$('modeVoice').onclick=()=>setMode(true);$('modeText').onclick=()=>setMode(false);
function setMode(voice){$('modeVoice').classList.toggle('active',voice);$('modeText').classList.toggle('active',!voice);
$('voiceNote').textContent=voice?'Voice mode: speak your answer like a voice note. Camera stays off. In this preview recording is not saved.':'Text mode: type your answer. Muse will help you shorten and sharpen it.';
if(!voice)$('answer').focus()}
$('notes').value=localStorage.getItem('wn-iv-notes')||'';
$('notes').oninput=e=>localStorage.setItem('wn-iv-notes',e.target.value);
$('makeSummary').onclick=()=>{save();const done=Object.values(answers).filter(a=>a&&a.length>20).length;
$('summary').innerHTML=`<b>Muse summary (sample)</b><p>You answered ${done} of ${QUESTIONS.length} questions with real detail.</p><p><b>Strength:</b> your proof story is specific. <b>Improve:</b> shorten the opening, add one measurable result, and end each answer by linking back to this role.</p><p>Full prep adds role matched questions, stronger phrasing for every answer and a salary script.</p>`};
$('ivForm').onsubmit=e=>{e.preventDefault();$('ivFormMsg').textContent='Preview only: nothing was submitted. On approval this request enters the admin queue like CV Studio.'};
render();
